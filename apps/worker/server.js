require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const axios = require("axios");

const { downloadYoutube, getVideoTitle } = require("./downloadService");
const { transcribeVideo } = require("./transcriptionService");
const { analyzeTranscript } = require("./analysisService");
const { createAllClips, renderFinal, trimClip, rebase, normalizeAspect, normalizeQuality, getOutputSize, playResXFor, safeUnlink } = require("./clipService");
const { generateASS } = require("./captionService");
const { translateCaptionData } = require("./captionTranslationService");
const { getAudioDuration } = require("./audioService");
const { downloadImage } = require("./mediaUtils");
const { uploadToS3, downloadFromS3, putJson, getJson, deleteFromS3 } = require("./services/s3Service");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Only the ReelScribe website (which knows this shared secret) can use this server —
// otherwise it is a public YouTube-download + AI pipeline anyone could hammer for free.
// If INTERNAL_SECRET is missing the server refuses everything instead of silently allowing it.
function internalAuth(req, res, next) {
  const secret = process.env.INTERNAL_SECRET;
  if (!secret) return res.status(503).json({ success: false, error: "Server is not configured." });
  const given = String(req.headers["x-internal-key"] || "");
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(secret).digest();
  if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ success: false, error: "Unauthorized" });
  next();
}

app.get("/", (req, res) => {
  res.json({ success: true, service: "ReelScribe Clip Server" });
});

// An error whose message is safe to show to the user (reported as {success:false,error}, not a 500).
class UserError extends Error {}

const DOWNLOAD_DIR = path.join(__dirname, "downloads");
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

// Longest uploaded video each plan may process (the website already checks YouTube links itself,
// it can't probe an uploaded object, so uploads are checked here). Referral cuts use "starter".
const PLAN_MAX_MIN = { creator: 120, starter: 40, pro: 70, agency: 120 };
const UPLOAD_EXT = new Set([".mp4", ".mov", ".webm", ".mkv", ".m4v"]);

// ── Live progress back to the website ───────────────────────────────────────
// Posts stage changes and each finished clip to the website so it can show clips one by one.
// Needs WEBSITE_URL in .env (e.g. https://reelscribe.site). Sent in order, never blocks rendering,
// and a failure is only logged: the final /analyze-video response always carries every clip.
function makeReporter(jobId, progressPath) {
  const base = String(process.env.WEBSITE_URL || "").replace(/\/+$/, "");
  const enabled = !!(base && jobId && typeof jobId === "string" && typeof progressPath === "string" && progressPath.startsWith("/internal/"));
  let chain = Promise.resolve();
  const report = (body) => {
    if (!enabled) return;
    chain = chain.then(() =>
      axios.post(base + progressPath, { jobId, ...body }, { headers: { "x-internal-key": process.env.INTERNAL_SECRET }, timeout: 15000 })
        .catch(e => console.warn("[progress] not delivered:", e.message))
    );
  };
  // Give in-flight reports a moment to land before the final response goes out.
  const drain = () => Promise.race([chain, new Promise(r => setTimeout(r, 20000))]);
  return { report, drain };
}

function clipTranscript(words, segments) {
  const fromSegments = (segments || []).map(s => String(s.text || "").trim()).filter(Boolean).join(" ");
  const text = fromSegments || (words || []).map(w => w.word).join(" ");
  return text.slice(0, 1500);
}

// ── Main pipeline ───────────────────────────────────────────────────────────
// YouTube URL or uploaded file -> transcribe -> AI clip picks -> render clips (+ caption-free masters)
// -> upload each to S3 as soon as it is ready -> return signed URLs.
app.post("/analyze-video", internalAuth, async (req, res) => {
  const { url, sourceKey, sourceType, captionSettings, brandKit, plan, clipCount, referralCut = false, watermark = false, jobId, progressPath } = req.body || {};
  const isUpload = sourceType === "upload" || (!url && !!sourceKey);
  const language = captionSettings?.language || "hindi";
  const procPlan = PLAN_MAX_MIN[plan] ? plan : "starter";

  if (isUpload) {
    const key = String(sourceKey || "");
    if (!/^uploads\/[A-Za-z0-9._\-\/]+$/.test(key) || key.includes("..") || !UPLOAD_EXT.has(path.extname(key).toLowerCase())) {
      return res.status(400).json({ success: false, error: "Invalid upload reference." });
    }
  } else if (!url) {
    return res.status(400).json({ success: false, error: "URL required" });
  }

  const { report, drain } = makeReporter(jobId, progressPath);
  const runId = crypto.randomUUID();
  let videoFile, audioFile, logoFile;

  try {
    report({ stage: "downloading" });
    let videoTitle = null;
    if (isUpload) {
      videoFile = path.join(DOWNLOAD_DIR, `${runId}${path.extname(sourceKey).toLowerCase()}`);
      await downloadFromS3(sourceKey, videoFile);
      const minutes = (await getAudioDuration(videoFile)) / 60;
      if (minutes > PLAN_MAX_MIN[procPlan]) {
        throw new UserError(`This video is ${Math.ceil(minutes)} min long. The ${procPlan} plan supports videos up to ${PLAN_MAX_MIN[procPlan]} min. Try a shorter video or upgrade your plan.`);
      }
    } else {
      const [downloadedFile, title] = await Promise.all([downloadYoutube(url), getVideoTitle(url)]);
      videoFile = downloadedFile;
      videoTitle = title;
    }

    let sourceDurationSec = 0;
    try {
      sourceDurationSec = Math.round(await getAudioDuration(videoFile));
    } catch (e) {
      console.warn(`[${runId}] duration probe skipped:`, e.message);
    }

    console.log(`[${runId}] transcribing...`);
    report({ stage: "transcribing" });
    const transcript = await transcribeVideo(videoFile);
    audioFile = videoFile.replace(/\.[^.]+$/, ".mp3");
    if (!sourceDurationSec && fs.existsSync(audioFile)) {
      try {
        sourceDurationSec = Math.round(await getAudioDuration(audioFile));
      } catch {}
    }

    console.log(`[${runId}] finding best moments...`);
    report({ stage: "analyzing" });
    let analysis;
    try {
      analysis = await analyzeTranscript(transcript.text, transcript.segments, procPlan);
    } catch (e) {
      if (/No clips could be found|invalid timestamps|Empty transcript/i.test(e.message)) throw new UserError(e.message);
      throw e;
    }

    let captionSegments = transcript.segments;
    let captionWords = transcript.words;
    const captionsEnabled = !!captionSettings && captionSettings.captionsEnabled === true && captionSettings.enabled !== false;
    if (captionsEnabled && language !== "hindi") {
      console.log(`[${runId}] translating captions to ${language}...`);
      const translated = await translateCaptionData(transcript.segments, language);
      captionSegments = translated.segments;
      captionWords = translated.words || transcript.words;
    }

    // Brand logo (paid plans only; the website sends brandKit:null for referral cuts).
    let logoPosition;
    if (brandKit && brandKit.logoUrl && !referralCut) {
      try {
        logoFile = path.join(DOWNLOAD_DIR, `${runId}_logo`);
        await downloadImage(brandKit.logoUrl, logoFile);
        logoPosition = brandKit.logoPosition;
      } catch (e) {
        console.warn(`[${runId}] logo skipped:`, e.message);
        safeUnlink(logoFile); logoFile = undefined;
      }
    }

    const requestedClipCount = Math.max(0, Math.min(8, Number(clipCount || 0)));
    if (requestedClipCount > 0 && Array.isArray(analysis.clips) && analysis.clips.length > requestedClipCount) {
      analysis.clips = [...analysis.clips]
        .sort((a, b) => Number(b.viralScore || 0) - Number(a.viralScore || 0))
        .slice(0, requestedClipCount);
    }

    console.log(`[${runId}] captionSettings => style=${captionSettings?.style}, lang=${language}, pos=${captionSettings?.position}, size=${captionSettings?.size}, autoCutPauses=${captionSettings?.autoCutPauses}`);
    console.log(`[${runId}] rendering ${analysis.clips.length} clip(s)...`);
    report({ stage: "rendering", totalClips: analysis.clips.length });

    const clips = [];
    await createAllClips(videoFile, analysis.clips, captionSegments, captionWords, captionSettings, !!watermark, {
      runId, logoPath: logoFile, logoPosition,
      originalWords: transcript.words, originalSegments: transcript.segments,
      // Runs right after each clip is rendered, so the website can show it immediately.
      onClip: async (clip) => {
        const id = crypto.randomUUID();
        const s3Key = `clips/${id}.mp4`;
        const url_ = await uploadToS3(clip.file, s3Key);

        // Caption-free master + word timings: lets the editor re-caption / re-frame / add a logo later.
        let masterKey = "";
        try {
          await uploadToS3(clip.masterFile, `masters/${id}.mp4`);
          await putJson(`masters/${id}.json`, { words: clip.masterWords, segments: clip.masterSegments, duration: clip.duration });
          masterKey = `masters/${id}.mp4`;
        } catch (e) {
          console.warn(`[${runId}] master upload skipped:`, e.message);
        }

        const out = {
          title: clip.title, reason: clip.reason, viralScore: clip.viralScore,
          duration: Math.round(clip.end - clip.start), url: url_, s3Key,
          sourceKey: masterKey, transcript: clipTranscript(clip.masterWords, clip.masterSegments)
        };
        clips.push(out);
        report({ clip: out });
      }
    });

    await drain();
    console.log(`[${runId}] done: ${clips.length} clip(s)`);
    res.json({ success: true, clips, videoTitle, videoDurationSec: sourceDurationSec });
  } catch (err) {
    console.error(`[${runId}] analyze-video failed:`, err.message);
    await drain().catch(() => {});
    if (err instanceof UserError) return res.json({ success: false, error: err.message });
    res.status(500).json({ success: false, error: err.message });
  } finally {
    safeUnlink(videoFile); safeUnlink(audioFile); safeUnlink(logoFile);
  }
});

// ── Clip editor ─────────────────────────────────────────────────────────────
// POST /edit-clip { inputKey, mode: "trim"|"rerender", startSec, endSec, focusX, aspectRatio, captionSettings, brandKit, plan }
//   trim     -> inputKey is the finished clip ("clips/..."): cut [startSec, endSec], captions stay as burned.
//   rerender -> inputKey is the caption-free master ("masters/..."): re-frame, logo, then re-burn captions.
// Responds { success, clip: { url, s3Key, duration } } and always creates a NEW file (the original is untouched).
const KEY_RE = /^(clips|masters)\/[A-Za-z0-9._-]+\.mp4$/;

app.post("/edit-clip", internalAuth, async (req, res) => {
  const { inputKey, mode, captionSettings, brandKit } = req.body || {};
  const startSec = Number(req.body?.startSec ?? 0);
  let endSec = Number(req.body?.endSec);

  if (!KEY_RE.test(String(inputKey || ""))) return res.status(400).json({ success: false, error: "Invalid clip reference." });
  if (mode !== "trim" && mode !== "rerender") return res.status(400).json({ success: false, error: "Invalid mode." });
  if (mode === "rerender" && !String(inputKey).startsWith("masters/")) return res.status(400).json({ success: false, error: "Re-render needs the caption-free master." });
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec < 0 || endSec <= startSec) return res.status(400).json({ success: false, error: "Invalid time range." });

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "edit-"));
  try {
    const input = path.join(dir, "in.mp4");
    const output = path.join(dir, "out.mp4");
    await downloadFromS3(inputKey, input);

    const total = await getAudioDuration(input);
    if (startSec >= total) return res.status(400).json({ success: false, error: "The start time is beyond the end of the clip." });
    endSec = Math.min(endSec, total);
    const duration = endSec - startSec;
    if (duration < 1) return res.status(400).json({ success: false, error: "The selected range is too short." });

    if (mode === "trim") {
      await trimClip(input, output, startSec, duration);
    } else {
      const cs = captionSettings && typeof captionSettings === "object" ? captionSettings : null;
      const aspect = normalizeAspect(req.body.aspectRatio || cs?.aspectRatio);
      const quality = normalizeQuality(cs?.quality);
      const bodyFocus = req.body.focusX;
      const focusX = bodyFocus !== null && bodyFocus !== undefined && bodyFocus !== "" && Number.isFinite(Number(bodyFocus)) ? Number(bodyFocus) : cs?.reframe?.focusX;
      const { w, h } = getOutputSize(aspect, quality);
      const captionsOn = !!cs && cs.captionsEnabled === true && cs.enabled !== false;

      let assFile = null;
      if (captionsOn) {
        // Word timings saved next to the master (relative to the master). Older masters: transcribe the short clip again.
        const sidecar = await getJson(String(inputKey).replace(/\.mp4$/, ".json"));
        let words = sidecar?.words, segments = sidecar?.segments;
        if (!Array.isArray(words) || !Array.isArray(segments)) {
          const t = await transcribeVideo(input);
          words = t.words; segments = t.segments;
        }
        const language = cs.language || "hindi";
        if (language !== "hindi") {
          const translated = await translateCaptionData(segments, language);
          segments = translated.segments;
          words = translated.words || words;
        }
        assFile = path.join(dir, "captions.ass");
        generateASS({ words, segments, clipStart: startSec, clipEnd: endSec, settings: cs, outputPath: assFile, playResX: playResXFor(w, h) });
      }

      let logoPath;
      if (brandKit && brandKit.logoUrl) {
        try { logoPath = path.join(dir, "logo"); await downloadImage(brandKit.logoUrl, logoPath); }
        catch (e) { console.warn("[edit-clip] logo skipped:", e.message); logoPath = undefined; }
      }

      await renderFinal({
        masterFile: input, out: output, aspect, quality, focusX, assFile,
        logoPath, logoPosition: brandKit?.logoPosition, watermark: false,
        startSec, durationSec: duration
      });
    }

    const s3Key = `clips/${crypto.randomUUID()}.mp4`;
    const url = await uploadToS3(output, s3Key);
    res.json({ success: true, clip: { url, s3Key, duration: Math.round(duration) } });
  } catch (err) {
    console.error("[edit-clip] failed:", err.message);
    res.status(500).json({ success: false, error: "Render failed" });
  } finally {
    fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

// The website calls this to enforce the "auto-deleted after 24h" promise shown in the UI.
// Deleting each key is best-effort — one bad key shouldn't block the rest.
// A master's word-timing file (masters/<id>.json) is deleted together with the master.
app.post("/delete-clips", internalAuth, async (req, res) => {
  const keys = Array.isArray(req.body?.keys) ? req.body.keys.filter(k => typeof k === "string" && k && !k.includes("..")) : [];
  const all = [...new Set(keys.flatMap(k => (/^masters\/.+\.mp4$/.test(k) ? [k, k.replace(/\.mp4$/, ".json")] : [k])))];
  const results = await Promise.allSettled(all.map(key => deleteFromS3(key)));
  const failed = results.map((r, i) => (r.status === "rejected" ? all[i] : null)).filter(Boolean);
  res.json({ success: true, deleted: all.length - failed.length, failed });
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log("Clip Server running on port", PORT);
});
