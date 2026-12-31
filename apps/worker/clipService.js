const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { generateASS } = require("./captionService");
const { detectFaceFocusX } = require("./faceTrackService");

const CLIP_DIR = path.join(__dirname, "clips");

if (!fs.existsSync(CLIP_DIR)) {
  fs.mkdirSync(CLIP_DIR, { recursive: true });
}

// ── Output format ───────────────────────────────────────────────────────────
// The website sends captionSettings.aspectRatio ("9:16" | "1:1" | "4:5" | "16:9") and
// captionSettings.quality ("720p" | "1080p" | "4K"). The short side of the video is
// 720 or 1080 px. Source videos are downloaded at max 1080p, so "4K" is capped at
// 1080p instead of upscaling (which would only make files bigger and slower).
const RATIOS = { "9:16": 9 / 16, "1:1": 1, "4:5": 4 / 5, "16:9": 16 / 9 };
const SHORT_SIDE = { "720p": 720, "1080p": 1080, "4k": 1080 };
const CRF = { "720p": 24, "1080p": 21, "4k": 21 };

function normalizeAspect(a) {
  const key = String(a || "").trim().split(/\s+/)[0];
  return RATIOS[key] ? key : "9:16";
}
function normalizeQuality(q) {
  const key = String(q || "").trim().toLowerCase();
  return SHORT_SIDE[key] ? key : "1080p";
}
const even = n => Math.max(2, Math.round(n / 2) * 2);

function getOutputSize(aspect, quality) {
  const r = RATIOS[normalizeAspect(aspect)];
  const short = SHORT_SIDE[normalizeQuality(quality)];
  return r <= 1 ? { w: even(short), h: even(short / r) } : { w: even(short * r), h: even(short) };
}

// Captions are authored on a 960-unit-high canvas (the dashboard's "margin from bottom" slider is 0-960).
// The canvas width follows the output ratio so text keeps its proportions in every format.
function playResXFor(w, h) {
  return Math.round((960 * w) / h);
}

// Crop around a horizontal focus point (0-100) to the target ratio, then scale to the output size.
function reframeFilter(w, h, focusX) {
  const r = (w / h).toFixed(6);
  const f = Math.min(100, Math.max(0, Number.isFinite(Number(focusX)) ? Number(focusX) : 50));
  const fx = (f / 100).toFixed(4);
  return `crop='min(iw,ih*${r})':'min(ih,iw/${r})':'(iw-min(iw,ih*${r}))*${fx}':'(ih-min(ih,iw/${r}))/2',scale=${w}:${h}:flags=lanczos,setsar=1`;
}

const LOGO_POS = {
  "top-left": "x=W*0.04:y=H*0.04",
  "top-right": "x=W-w-W*0.04:y=H*0.04",
  "bottom-left": "x=W*0.04:y=H-h-H*0.04",
  "bottom-right": "x=W-w-W*0.04:y=H-h-H*0.04"
};

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    execFile("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { maxBuffer: 1024 * 1024 * 50 }, (err, stdout, stderr) => {
      if (err) return reject(new Error((stderr || err.message).slice(-600)));
      resolve();
    });
  });
}

const safeUnlink = f => { try { if (f && fs.existsSync(f)) fs.unlinkSync(f); } catch (e) { /* best effort */ } };

// Caption-free "master": the same moment cut from the source at its ORIGINAL framing (max 1920px side).
// Re-captioning, re-framing and logo edits later start from this file, so they never stack on burned-in text.
function renderMaster(videoFile, start, duration, out) {
  return runFfmpeg([
    "-ss", String(start), "-i", videoFile, "-t", String(duration),
    "-vf", "scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out
  ]);
}

/**
 * Final clip from a master: reframe -> (logo) -> captions -> (watermark).
 * o: { masterFile, out, aspect, quality, focusX, assFile, logoPath, logoPosition, watermark, startSec, durationSec }
 */
async function renderFinal(o) {
  const attempt = async (useLogo, useExtras) => {
    const { w, h } = getOutputSize(o.aspect, o.quality);
    const crf = CRF[normalizeQuality(o.quality)];
    const pre = [];
    if (useExtras && o.cinemaLook) {
      pre.push("eq=contrast=1.08:brightness=-0.02:saturation=1.12,vignette=PI/4");
    }
    const post = [];
    if (o.assFile && fs.existsSync(o.assFile)) {
      post.push(`ass=${o.assFile.replace(/\\/g, "/").replace(/:/g, "\\\\:")}`);
    }
    if (o.watermark) {
      const fsz = Math.max(14, Math.round(Math.min(w, h) * 0.028));
      post.push(`drawtext=text=ContentOS:fontcolor=white@0.55:fontsize=${fsz}:box=1:boxcolor=black@0.25:boxborderw=${Math.round(fsz * 0.45)}:x=w-tw-${fsz}:y=h-th-${fsz}`);
    }
    const base = [reframeFilter(w, h, o.focusX), ...pre].join(",");

    const totalDur = Number(o.clipDurationSec || o.durationSec || 0);
    const wantOutro = Boolean(useExtras && o.punchlineOutro && totalDur >= 5);
    const outroStart = Math.max(1, totalDur - 2.2);
    const wantBgm = Boolean(useExtras && o.ambientBgm);

    const args = [];
    if (o.startSec) args.push("-ss", String(o.startSec));
    args.push("-i", o.masterFile);
    if (useLogo) args.push("-i", o.logoPath);
    if (o.durationSec) args.push("-t", String(o.durationSec));

    const fcParts = [];
    let vLabel = "[v0]";
    fcParts.push(`[0:v]${base}[v0]`);

    if (wantOutro) {
      // Smooth punch-in zoom on the last 2.2s for viral punchline emphasis
      fcParts.push(`[v0]split[vm][vz];[vz]scale=iw*1.12:ih*1.12,crop=${w}:${h}[vzoom];[vm][vzoom]overlay=0:0:enable='gte(t,${outroStart.toFixed(2)})'[voutro]`);
      vLabel = "[voutro]";
    }

    if (useLogo) {
      const pos = LOGO_POS[o.logoPosition] || LOGO_POS["top-right"];
      const logoH = even(h * 0.065);
      fcParts.push(`[1:v]scale=-2:${logoH}[lg];${vLabel}[lg]overlay=${pos}[vlogo]`);
      vLabel = "[vlogo]";
    }

    if (post.length) {
      fcParts.push(`${vLabel}${post.join(",")}[vfinal]`);
      vLabel = "[vfinal]";
    }

    let aMap = "0:a?";
    if (wantBgm || wantOutro) {
      // Synthesized copyright-free dark podcast ambient drone + optional punchline 55Hz sub-bass drop
      const bgmExpr = wantBgm
        ? "0.028*sin(2*PI*55*t)+0.018*sin(2*PI*82.41*t)+0.012*sin(2*PI*110*t)"
        : "0";
      const dropExpr = wantOutro
        ? `+between(t,${outroStart.toFixed(2)},${(outroStart + 1.8).toFixed(2)})*0.18*sin(2*PI*(62-12*(t-${outroStart.toFixed(2)}))*t)*exp(-1.8*(t-${outroStart.toFixed(2)}))`
        : "";
      fcParts.push(`aevalsrc='${bgmExpr}${dropExpr}':s=44100:c=stereo:d=${Math.max(5, Math.ceil(totalDur || 30))}[synth]`);
      fcParts.push(`[0:a][synth]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[afinal]`);
      aMap = "[afinal]";
    }

    args.push("-filter_complex", fcParts.join(";"), "-map", vLabel, "-map", aMap);
    args.push(
      "-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", o.out
    );
    await runFfmpeg(args);
  };

  const wantLogo = !!(o.logoPath && fs.existsSync(o.logoPath));
  const wantExtras = Boolean(o.cinemaLook || o.ambientBgm || o.punchlineOutro);
  try {
    await attempt(wantLogo, wantExtras);
  } catch (err) {
    if (!wantLogo && !wantExtras) throw err;
    console.error("Enhanced render failed, falling back to clean render:", err.message);
    await attempt(false, false);
  }
}

// Cut [startSec, endSec] out of an already finished clip (captions stay as they are burned).
function trimClip(input, out, startSec, durationSec) {
  return runFfmpeg([
    "-ss", String(startSec), "-i", input, "-t", String(durationSec),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out
  ]);
}

// Re-base items (words / segments in full-video time) onto the clip's own 0..duration timeline.
function rebase(items, start, end) {
  return (Array.isArray(items) ? items : [])
    .filter(x => x && Number(x.end) > start && Number(x.start) < end)
    .map(x => ({ ...x, start: Math.max(0, Number(x.start) - start), end: Math.min(end - start, Number(x.end) - start) }));
}

const MAX_CLIP_SECONDS = 120;

/**
 * Renders every clip. For each clip it creates a caption-free master and the final captioned clip, then calls
 * opts.onClip(result, index) so the caller can upload it right away (this is what lets the website show clips
 * one by one). One bad clip never kills the batch. Local files are deleted after onClip returns.
 *
 * words/segments are what the captions are drawn from (already translated when needed), in full-video time.
 * opts.originalWords / opts.originalSegments are the untranslated ones, stored next to the master for later edits.
 */
async function createAllClips(videoFile, clips, segments, words, captionSettings, watermark = false, opts = {}) {
  const runId = opts.runId || crypto.randomUUID();
  const results = [];
  const aspect = normalizeAspect(captionSettings?.aspectRatio);
  const quality = normalizeQuality(captionSettings?.quality);
  const focusX = captionSettings?.reframe?.focusX;
  const { w, h } = getOutputSize(aspect, quality);
  const playResX = playResXFor(w, h);
  const captionsOn = !!captionSettings && captionSettings.captionsEnabled === true && captionSettings.enabled !== false;

  for (let i = 0; i < clips.length; i++) {
    const idx = i + 1;
    const start = Number(clips[i].start);
    const end = Math.min(Number(clips[i].end), start + MAX_CLIP_SECONDS);
    const duration = end - start;
    const masterFile = path.join(CLIP_DIR, `${runId}_m${idx}.mp4`);
    const file = path.join(CLIP_DIR, `${runId}_c${idx}.mp4`);
    const assFile = path.join(CLIP_DIR, `${runId}_c${idx}.ass`);
    try {
      if (!(duration > 0)) throw new Error(`Invalid clip range for clip ${idx}: start=${start} end=${end}`);

      await renderMaster(videoFile, start, duration, masterFile);

      if (captionsOn) {
        generateASS({
          words: rebase(words, start, end), segments: rebase(segments, start, end),
          clipStart: 0, clipEnd: duration, settings: captionSettings, outputPath: assFile, playResX
        });
      }

      let clipFocusX = focusX;
      if (captionSettings?.smartFaceCrop && clipFocusX === undefined) {
        clipFocusX = await detectFaceFocusX(masterFile, 50);
      }

      await renderFinal({
        masterFile, out: file, aspect, quality, focusX: clipFocusX, assFile: captionsOn ? assFile : null,
        logoPath: opts.logoPath, logoPosition: opts.logoPosition, watermark,
        clipDurationSec: duration,
        cinemaLook: Boolean(captionSettings?.cinemaLook),
        ambientBgm: Boolean(captionSettings?.ambientBgm),
        punchlineOutro: Boolean(captionSettings?.punchlineOutro),
      });

      const result = {
        ...clips[i], start, end, file, masterFile,
        masterWords: rebase(opts.originalWords || words, start, end),
        masterSegments: rebase(opts.originalSegments || segments, start, end),
        duration
      };
      if (opts.onClip) await opts.onClip(result, i);
      results.push(result);
    } catch (err) {
      // Don't let one bad clip kill the whole batch — skip and continue.
      console.error(`Clip ${idx} failed:`, err.message);
    } finally {
      safeUnlink(file); safeUnlink(masterFile); safeUnlink(assFile);
    }
  }

  if (results.length === 0) {
    throw new Error("All clips failed to render.");
  }

  return results;
}

module.exports = {
  createAllClips, renderFinal, trimClip, rebase,
  normalizeAspect, normalizeQuality, getOutputSize, playResXFor, CLIP_DIR, safeUnlink
};
