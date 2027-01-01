const express = require("express");
const { requireAuth } = require("../lib/auth");
const { computeClipExpiresAt } = require("../lib/retention");

function createClipsRouter({ User, ClipJob, Project, getPresignedDownloadUrl, getPresignedPreviewUrl, deleteS3Object }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // Short-lived per-s3Key signed preview URL cache (30 min TTL) to avoid re-signing up to 30 URLs on every list request
  const previewUrlCache = new Map();
  const PREVIEW_TTL_MS = 30 * 60 * 1000;
  async function getCachedPreviewUrl(key) {
    if (!key || typeof getPresignedPreviewUrl !== "function") return null;
    const hit = previewUrlCache.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.url;
    const signed = await getPresignedPreviewUrl({ key }).catch(() => null);
    if (signed) {
      if (previewUrlCache.size > 500) previewUrlCache.clear();
      previewUrlCache.set(key, { url: signed, expiresAt: Date.now() + PREVIEW_TTL_MS });
    }
    return signed;
  }

  // GET /api/clips — Flatten user's clips with inline preview URLs & retention expiry timestamps
  router.get("/", async (req, res, next) => {
    try {
      const { q, favorite, projectId } = req.query;
      const query = { userEmail: req.authUser.email };
      if (projectId) query.projectId = projectId;

      const jobs = await ClipJob.find(query).select("projectId ytTitle sourceType createdAt clips").sort({ createdAt: -1 }).limit(100).lean();
      const searchLower = q ? String(q).trim().toLowerCase() : "";
      const now = Date.now();

      const rawClips = [];
      for (const job of jobs) {
        (job.clips || []).forEach((clip, index) => {
          if (clip.deleted) return;
          const expiresAt = computeClipExpiresAt(clip, job.createdAt);
          if (expiresAt.getTime() <= now) return;

          if (favorite === "true" && !clip.favorite) return;
          if (searchLower) {
            const hay = `${clip.title || ""} ${clip.hook || ""} ${job.ytTitle || ""}`.toLowerCase();
            if (!hay.includes(searchLower)) return;
          }
          rawClips.push({
            id: `${job._id}:${index}`,
            jobId: String(job._id),
            clipIndex: index,
            projectId: job.projectId ? String(job.projectId) : null,
            sourceTitle: job.ytTitle || "Uploaded Video",
            sourceType: job.sourceType || "upload",
            title: clip.title || `Clip #${index + 1}`,
            hook: clip.hook || "",
            reason: clip.reason || "",
            duration: clip.duration || 0,
            score: clip.score ?? null,
            status: clip.status || "rendered",
            favorite: Boolean(clip.favorite),
            downloaded: Boolean(clip.downloaded),
            downloadedAt: clip.downloadedAt || null,
            expiresAt: expiresAt.toISOString(),
            url: clip.url || "",
            s3Key: clip.s3Key || "",
            sourceKey: clip.sourceKey || "",
            createdAt: job.createdAt,
          });
        });
      }

      // Generate inline preview URLs for first-frame video thumbnails (capped to latest 30 for speed)
      const clips = await Promise.all(
        rawClips.map(async (c, i) => {
          let previewUrl = c.url || "";
          if (i < 30 && c.s3Key) {
            const signed = await getCachedPreviewUrl(c.s3Key);
            if (signed) previewUrl = signed;
          }
          return { ...c, previewUrl };
        })
      );

      return res.json({ clips });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/clips/:jobId/:clipIndex — Rename or favorite a clip
  router.patch("/:jobId/:clipIndex", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      if (!Number.isInteger(idx) || idx < 0) return res.status(400).json({ error: "Invalid clip selection." });

      const job = await ClipJob.findOne({ _id: req.params.jobId, userEmail: req.authUser.email });
      if (!job || !job.clips[idx] || job.clips[idx].deleted) {
        return res.status(404).json({ error: "Clip not found." });
      }

      if (typeof req.body?.title === "string" && req.body.title.trim()) {
        job.clips[idx].title = req.body.title.trim().slice(0, 140);
      }
      if (typeof req.body?.favorite === "boolean") {
        job.clips[idx].favorite = req.body.favorite;
      }

      await job.save();
      return res.json({ ok: true, clip: job.clips[idx] });
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/clips/:jobId/:clipIndex/download — Signed download URL + starts 24h auto-cleanup timer
  router.get("/:jobId/:clipIndex/download", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      const job = await ClipJob.findOne({ _id: req.params.jobId, userEmail: req.authUser.email });
      if (!job || !job.clips[idx] || job.clips[idx].deleted) {
        return res.status(404).json({ error: "Clip not found." });
      }
      const clip = job.clips[idx];
      const signedUrl =
        clip.s3Key && typeof getPresignedDownloadUrl === "function"
          ? await getPresignedDownloadUrl({ key: clip.s3Key, filename: `${clip.title || "clip"}.mp4` })
          : clip.url || null;

      if (!signedUrl) {
        return res.status(404).json({ error: "This clip file is no longer available." });
      }

      // Mark downloaded so retention cleanup deletes it 24 hours later to save storage
      if (!clip.downloaded) {
        clip.downloaded = true;
        clip.downloadedAt = new Date();
        await job.save();
      }

      const expiresAt = computeClipExpiresAt(clip, job.createdAt).toISOString();
      return res.json({ downloadUrl: signedUrl, expiresAt });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/clips/:jobId/:clipIndex — Delete clip from workspace and S3
  router.delete("/:jobId/:clipIndex", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      const job = await ClipJob.findOne({ _id: req.params.jobId, userEmail: req.authUser.email });
      if (!job || !job.clips[idx]) return res.status(404).json({ error: "Clip not found." });

      const key = job.clips[idx].s3Key;
      if (key && typeof deleteS3Object === "function") {
        await deleteS3Object({ key });
      }

      job.clips[idx].deleted = true;
      await job.save();
      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createClipsRouter;
