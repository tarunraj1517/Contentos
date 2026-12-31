const express = require("express");
const { requireAuth } = require("../lib/auth");

function createClipsRouter({ User, ClipJob, Project, getPresignedDownloadUrl }) {
  const router = express.Router();
  router.use(requireAuth(User));

  // GET /api/clips — Flatten user's clips across ClipJobs with search/favorite/project filters
  router.get("/", async (req, res, next) => {
    try {
      const { q, favorite, projectId } = req.query;
      const query = { userEmail: req.authUser.email };
      if (projectId) query.projectId = projectId;

      const jobs = await ClipJob.find(query).sort({ createdAt: -1 }).limit(100).lean();
      const searchLower = q ? String(q).trim().toLowerCase() : "";

      const clips = [];
      for (const job of jobs) {
        (job.clips || []).forEach((clip, index) => {
          if (clip.deleted) return;
          if (favorite === "true" && !clip.favorite) return;
          if (searchLower) {
            const hay = `${clip.title || ""} ${clip.hook || ""} ${job.ytTitle || ""}`.toLowerCase();
            if (!hay.includes(searchLower)) return;
          }
          clips.push({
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
            url: clip.url || "",
            s3Key: clip.s3Key || "",
            sourceKey: clip.sourceKey || "",
            createdAt: job.createdAt,
          });
        });
      }

      return res.json({ clips });
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /api/clips/:jobId/:clipIndex — Rename or favorite a clip
  router.patch("/:jobId/:clipIndex", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      if (!Number.isInteger(idx) || idx < 0) return res.status(400).json({ error: "Invalid clip index." });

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

  // GET /api/clips/:jobId/:clipIndex/download — Short-lived S3 signed download URL
  router.get("/:jobId/:clipIndex/download", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      const job = await ClipJob.findOne({ _id: req.params.jobId, userEmail: req.authUser.email }).lean();
      if (!job || !job.clips[idx] || job.clips[idx].deleted) {
        return res.status(404).json({ error: "Clip not found." });
      }
      const clip = job.clips[idx];
      const signedUrl =
        clip.s3Key && typeof getPresignedDownloadUrl === "function"
          ? await getPresignedDownloadUrl({ key: clip.s3Key, filename: `${clip.title || "clip"}.mp4` })
          : clip.url || null;

      if (!signedUrl) {
        return res.status(404).json({ error: "Download file is not available yet." });
      }
      return res.json({ downloadUrl: signedUrl });
    } catch (err) {
      return next(err);
    }
  });

  // DELETE /api/clips/:jobId/:clipIndex — Soft-delete clip
  router.delete("/:jobId/:clipIndex", async (req, res, next) => {
    try {
      const idx = Number(req.params.clipIndex);
      const job = await ClipJob.findOne({ _id: req.params.jobId, userEmail: req.authUser.email });
      if (!job || !job.clips[idx]) return res.status(404).json({ error: "Clip not found." });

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
