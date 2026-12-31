const express = require("express");
const { requireAuth, requireInternalWorker } = require("../lib/auth");
const { getPlanLimits } = require("../lib/plans");
const {
  enqueueJob,
  claimNextJob,
  heartbeatJob,
  completeJob,
  failJob,
} = require("../lib/queue");

function createJobsRouter({ User, Project, JobQueue, getPresignedUploadUrl }) {
  const router = express.Router();

  // POST /api/jobs/presign-upload — Server-side plan limit check + S3 signed upload URL
  router.post("/presign-upload", requireAuth(User), async (req, res, next) => {
    try {
      const { projectId, filename, contentType, fileSizeBytes } = req.body || {};
      const limits = getPlanLimits(req.authUser.plan);
      const maxBytes = limits.maxUploadMb * 1024 * 1024;

      if (!filename || !contentType || !Number.isFinite(Number(fileSizeBytes))) {
        return res.status(400).json({ error: "filename, contentType, and fileSizeBytes are required." });
      }
      if (!String(contentType).startsWith("video/")) {
        return res.status(400).json({ error: "Only video files are supported for project uploads." });
      }
      if (Number(fileSizeBytes) > maxBytes) {
        return res.status(413).json({
          error: `File exceeds your ${limits.label} plan upload limit of ${limits.maxUploadMb} MB.`,
        });
      }

      const project = await Project.findOne({ _id: projectId, userId: req.authUser._id, deletedAt: null });
      if (!project) return res.status(404).json({ error: "Project not found." });

      const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
      const s3Key = `uploads/${req.authUser._id}/${project._id}/${Date.now()}_${safeName}`;
      const uploadUrl = typeof getPresignedUploadUrl === "function"
        ? await getPresignedUploadUrl({ key: s3Key, contentType, maxBytes })
        : null;

      project.status = "uploading";
      project.source.type = "upload";
      project.source.originalFilename = safeName;
      project.source.s3Key = s3Key;
      project.source.fileSizeBytes = Number(fileSizeBytes);
      project.source.mimeType = String(contentType);
      await project.save();

      return res.json({ s3Key, uploadUrl, maxBytes });
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/jobs/enqueue — Queue AI Studio clip detection, rendering, or clip editor export
  router.post("/enqueue", requireAuth(User), async (req, res, next) => {
    try {
      const { projectId, type, payload = {}, idempotencyKey } = req.body || {};
      const allowedTypes = ["ai_detect_clips", "render_clips", "edit_clip", "auto_captions"];
      if (!allowedTypes.includes(type)) {
        return res.status(400).json({ error: `Unsupported job type: ${type}` });
      }

      const project = await Project.findOne({ _id: projectId, userId: req.authUser._id, deletedAt: null });
      if (!project) return res.status(404).json({ error: "Project not found." });

      const limits = getPlanLimits(req.authUser.plan);
      if ((req.authUser.processingMinutesUsedMonth || 0) >= limits.monthlyProcessingMin) {
        return res.status(402).json({
          error: `Monthly processing limit (${limits.monthlyProcessingMin} min) reached on ${limits.label} plan.`,
        });
      }

      const { job, deduplicated } = await enqueueJob({
        JobQueue,
        user: req.authUser,
        projectId: project._id,
        type,
        payload: {
          ...payload,
          source: project.source,
          brandKitId: project.brandKitId,
          watermark: limits.watermark,
          maxExportQuality: limits.maxExportQuality,
        },
        idempotencyKey,
      });

      project.status = "queued";
      project.latestQueueJobId = job._id;
      await project.save();

      return res.status(deduplicated ? 200 : 202).json({ job, deduplicated });
    } catch (err) {
      if (err.statusCode) return res.status(err.statusCode).json({ error: err.message, code: err.code });
      return next(err);
    }
  });

  // GET /api/jobs/:jobId — Live job status for Creator Dashboard
  router.get("/:jobId", requireAuth(User), async (req, res, next) => {
    try {
      const job = await JobQueue.findOne({ jobId: req.params.jobId, userId: req.authUser._id }).lean();
      if (!job) return res.status(404).json({ error: "Job not found." });
      return res.json({ job });
    } catch (err) {
      return next(err);
    }
  });

  // ── Internal EC2 Worker Queue Endpoints (protected by constant-time INTERNAL_SECRET) ──
  router.post("/worker/claim", requireInternalWorker, async (req, res, next) => {
    try {
      const workerId = String(req.body?.workerId || "").trim();
      if (!workerId) return res.status(400).json({ error: "workerId required." });
      const job = await claimNextJob({
        JobQueue,
        workerId,
        allowedTypes: req.body?.allowedTypes || null,
      });
      return res.json({ job: job || null });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/worker/:jobId/heartbeat", requireInternalWorker, async (req, res, next) => {
    try {
      const { workerId, stage, progressPct, completedClips, totalClips } = req.body || {};
      const job = await heartbeatJob({
        JobQueue,
        jobId: req.params.jobId,
        workerId,
        stage,
        progressPct,
        completedClips,
        totalClips,
      });
      if (!job) return res.status(404).json({ error: "Active job lease not found." });
      return res.json({ ok: true, leaseExpiresAt: job.leaseExpiresAt });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/worker/:jobId/complete", requireInternalWorker, async (req, res, next) => {
    try {
      const { workerId, result, telemetry } = req.body || {};
      const job = await completeJob({
        JobQueue,
        jobId: req.params.jobId,
        workerId,
        result,
        telemetry,
      });
      if (!job) return res.status(404).json({ error: "Active job lease not found." });

      if (job.projectId) {
        await Project.updateOne(
          { _id: job.projectId },
          {
            $set: { status: "ready" },
            $inc: {
              "usage.processingMinutes": Math.ceil((telemetry?.videoDurationSec || 0) / 60),
              "usage.estimatedAiCostUsd": Number(telemetry?.estimatedAiCostUsd || 0),
            },
          }
        );
      }
      return res.json({ ok: true, job });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/worker/:jobId/fail", requireInternalWorker, async (req, res, next) => {
    try {
      const { workerId, errorMessage } = req.body || {};
      const job = await failJob({
        JobQueue,
        jobId: req.params.jobId,
        workerId,
        errorMessage,
      });
      if (!job) return res.status(404).json({ error: "Active job lease not found." });

      if (job.status === "failed" && job.projectId) {
        await Project.updateOne({ _id: job.projectId }, { $set: { status: "failed" } });
      }
      return res.json({ ok: true, status: job.status, nextRetryAt: job.nextRetryAt });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createJobsRouter;
