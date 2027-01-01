require("dotenv").config();
const os = require("os");
const axios = require("axios");

const API_BASE_URL = (process.env.API_BASE_URL || process.env.WEBSITE_URL || "http://localhost:4000").replace(/\/+$/, "");
const INTERNAL_SECRET = process.env.INTERNAL_SECRET || process.env.INTERNAL_KEY || "";
const MAX_CONCURRENT_JOBS = Math.max(1, Number(process.env.MAX_CONCURRENT_JOBS || 2));
const POLL_INTERVAL_MS = Math.max(1000, Number(process.env.POLL_INTERVAL_MS || 4000));
const HEARTBEAT_INTERVAL_MS = 30 * 1000;
const WORKER_ID = process.env.WORKER_ID || `ec2-${os.hostname()}-${process.pid}`;

let activeJobs = 0;

function apiHeaders() {
  return {
    "x-internal-secret": INTERNAL_SECRET,
    "content-type": "application/json",
  };
}

function localRenderHeaders() {
  return {
    "x-internal-key": INTERNAL_SECRET,
    "content-type": "application/json",
  };
}

async function sendHeartbeat(jobId, data = {}) {
  try {
    await axios.post(
      `${API_BASE_URL}/api/jobs/worker/${encodeURIComponent(jobId)}/heartbeat`,
      { workerId: WORKER_ID, ...data },
      { headers: apiHeaders(), timeout: 15000 }
    );
  } catch (err) {
    console.error(`[worker:${WORKER_ID}] Heartbeat failed for ${jobId}:`, err.message);
  }
}

function buildEditClipPayload(p = {}) {
  const caps = p.captions && typeof p.captions === "object" ? p.captions : {};
  const inputKey =
    p.inputKey ||
    (p.sourceKey && String(p.sourceKey).startsWith("masters/") ? p.sourceKey : "") ||
    p.s3Key ||
    p.source?.s3Key ||
    "";
  const mode =
    p.mode ||
    (String(inputKey).startsWith("masters/") ? "rerender" : "trim");
  const startSec = Number(p.startSec ?? p.trimStart ?? 0);
  const endSec = Number(p.endSec ?? p.trimEnd ?? Math.max(startSec + 1, 30));
  const focusX = Number(p.focusX ?? p.focusPoint?.x ?? 50);
  const lang = String(caps.language || p.language || "hinglish").toLowerCase();

  return {
    inputKey,
    mode,
    startSec,
    endSec,
    focusX,
    aspectRatio: p.aspectRatio || "9:16",
    brandKit: p.brandKit || null,
    plan: p.plan || "creator",
    captionSettings: {
      captionsEnabled: caps.enabled !== false && p.autoCaptions !== false,
      enabled: caps.enabled !== false && p.autoCaptions !== false,
      style: caps.style || p.captionStyle || "podcast_gold_glow",
      position: caps.position || p.captionPosition || "bottom",
      size: caps.size || p.captionSize || "medium",
      language: lang,
      aspectRatio: p.aspectRatio || "9:16",
      quality: p.quality || p.maxExportQuality || "1080p",
      cinemaLook: p.cinemaLook !== false,
      smartFaceCrop: p.smartFaceTrack !== false && p.smartFaceCrop !== false,
      ambientBgm: Boolean(p.ambientBgm),
      punchlineOutro: Boolean(p.punchlineOutro),
      autoCutPauses: p.autoCutPauses !== false,
    },
  };
}

async function processJob(job) {
  const startedAt = Date.now();
  const hbTimer = setInterval(() => {
    sendHeartbeat(job.jobId, { stage: "processing" });
  }, HEARTBEAT_INTERVAL_MS);

  try {
    await sendHeartbeat(job.jobId, { stage: "downloading", progressPct: 10 });

    const localRenderUrl = (process.env.LOCAL_RENDER_URL || "http://127.0.0.1:5000").replace(/\/+$/, "");
    let result = {};
    const p = job.payload || {};

    if (job.type === "edit_clip") {
      await sendHeartbeat(job.jobId, { stage: "rendering", progressPct: 45 });
      const editPayload = buildEditClipPayload(p);
      const resp = await axios.post(`${localRenderUrl}/edit-clip`, editPayload, {
        headers: localRenderHeaders(),
        timeout: job.timeoutMs || 25 * 60 * 1000,
      });
      result = resp.data || {};
      if (result.success === false) {
        throw new Error(result.error || "Clip edit rendering failed.");
      }
    } else if (job.type === "ai_detect_clips" || job.type === "render_clips" || job.type === "auto_captions") {
      await sendHeartbeat(job.jobId, { stage: "analyzing", progressPct: 35 });

      const url = p.youtubeUrl || p.source?.youtubeUrl || "";
      const sourceKey = p.sourceKey || p.source?.s3Key || "";
      const sourceType = p.sourceType || p.source?.type || (sourceKey ? "upload" : "youtube");
      const lang = String(p.language || "hinglish").toLowerCase();

      const resp = await axios.post(
        `${localRenderUrl}/analyze-video`,
        {
          jobId: job.jobId,
          url,
          sourceKey,
          sourceType,
          plan: p.plan || "creator",
          clipCount: Math.max(1, Math.min(8, Number(p.clipCount || 3))),
          watermark: Boolean(p.watermark),
          brandKit: p.brandKit || null,
          captionSettings: {
            captionsEnabled: p.autoCaptions !== false,
            enabled: p.autoCaptions !== false,
            style: p.captionStyle || "podcast_gold_glow",
            position: p.captionPosition || "bottom",
            size: p.captionSize || "md",
            language: lang,
            aspectRatio: p.aspectRatio || "9:16",
            quality: p.maxExportQuality || "1080p",
            cinemaLook: p.cinemaLook !== false,
            smartFaceCrop: p.smartFaceCrop !== false,
            ambientBgm: Boolean(p.ambientBgm),
            punchlineOutro: Boolean(p.punchlineOutro),
            autoCutPauses: p.autoCutPauses !== false,
          },
        },
        {
          headers: localRenderHeaders(),
          timeout: job.timeoutMs || 25 * 60 * 1000,
        }
      );
      result = resp.data || {};
      if (result.success === false) {
        throw new Error(result.error || "Video processing failed.");
      }
    } else if (job.type === "cleanup_project_assets") {
      const resp = await axios.post(
        `${localRenderUrl}/delete-clips`,
        { keys: p.s3Keys || [] },
        { headers: localRenderHeaders(), timeout: 60 * 1000 }
      );
      result = resp.data || { cleaned: true };
    }

    const billedDurationSec = Number(
      result.videoDurationSec ||
        result.clip?.duration ||
        p.source?.durationSec ||
        (Array.isArray(result.clips) ? result.clips.reduce((s, c) => s + Number(c.duration || 0), 0) : 0)
    );

    await axios.post(
      `${API_BASE_URL}/api/jobs/worker/${encodeURIComponent(job.jobId)}/complete`,
      {
        workerId: WORKER_ID,
        result,
        telemetry: {
          processingMs: Date.now() - startedAt,
          videoDurationSec: billedDurationSec,
        },
      },
      { headers: apiHeaders(), timeout: 15000 }
    );
  } catch (err) {
    const detail = err.response?.data?.error || err.message || "Worker processing failed";
    const isFatal = /invalid youtube|invalid clip|invalid mode|invalid time|bot|cookies|sign in|no clips|empty transcript|exceeds|plan supports|unavailable|private video|400|403/i.test(detail);
    console.error(`[worker:${WORKER_ID}] Job ${job.jobId} failed (fatal=${isFatal}):`, detail);
    await axios
      .post(
        `${API_BASE_URL}/api/jobs/worker/${encodeURIComponent(job.jobId)}/fail`,
        { workerId: WORKER_ID, errorMessage: detail, fatal: isFatal },
        { headers: apiHeaders(), timeout: 15000 }
      )
      .catch(() => {});
  } finally {
    clearInterval(hbTimer);
    activeJobs = Math.max(0, activeJobs - 1);
  }
}

async function pollLoop() {
  if (!INTERNAL_SECRET) {
    console.error("[worker] INTERNAL_SECRET is required. Exiting.");
    process.exit(1);
  }

  console.log(`[worker:${WORKER_ID}] Polling ${API_BASE_URL} (maxConcurrent=${MAX_CONCURRENT_JOBS})`);

  setInterval(async () => {
    if (activeJobs >= MAX_CONCURRENT_JOBS) return;
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/jobs/worker/claim`,
        { workerId: WORKER_ID },
        { headers: apiHeaders(), timeout: 15000 }
      );
      if (data && data.job) {
        activeJobs += 1;
        processJob(data.job);
      }
    } catch (err) {
      if (err.code !== "ECONNREFUSED") {
        console.error(`[worker:${WORKER_ID}] Poll error:`, err.message);
      }
    }
  }, POLL_INTERVAL_MS);
}

if (require.main === module) {
  pollLoop();
}

module.exports = { pollLoop, processJob, buildEditClipPayload };
