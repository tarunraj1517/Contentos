const express = require("express");
const { requireAuth, requireInternalWorker } = require("../lib/auth");
const { getPlanLimits, normalizePlan } = require("../lib/plans");
const { sanitizeUserError, recordErrorEvent } = require("../lib/errorHandler");
const {
  enqueueJob,
  claimNextJob,
  heartbeatJob,
  completeJob,
  failJob,
} = require("../lib/queue");

function createJobsRouter({ User, Project, ClipJob, JobQueue, ErrorEvent, getPresignedUploadUrl }) {
  const router = express.Router();

  // POST /api/jobs/presign-upload — Server-side paid plan check + S3 signed upload URL
  router.post("/presign-upload", requireAuth(User), async (req, res, next) => {
    try {
      const { projectId, filename, contentType, fileSizeBytes } = req.body || {};
      const plan = normalizePlan(req.authUser.plan);
      const isAdmin = req.authUser.role === "admin";
      const limits = getPlanLimits(isAdmin && plan === "free" ? "agency" : plan);

      if (!isAdmin && limits.monthlyProcessingMin <= 0) {
        return res.status(402).json({
          error: "An active paid plan is required to upload videos and generate clips. Visit Plans & Billing to get started.",
        });
      }

      const maxBytes = limits.maxUploadMb * 1024 * 1024;

      if (!filename || !contentType || !Number.isFinite(Number(fileSizeBytes))) {
        return res.status(400).json({ error: "Please select a valid video file to upload." });
      }
      if (!String(contentType).startsWith("video/")) {
        return res.status(400).json({ error: "Only video files are supported for project uploads." });
      }
      if (Number(fileSizeBytes) > maxBytes) {
        return res.status(413).json({
          error: `This file exceeds your ${limits.label} plan upload limit of ${limits.maxUploadMb} MB.`,
        });
      }

      const project = await Project.findOne({ _id: projectId, userId: req.authUser._id, deletedAt: null });
      if (!project) return res.status(404).json({ error: "Project not found." });

      const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
      const s3Key = `uploads/${req.authUser._id}/${project._id}/${Date.now()}_${safeName}`;
      const uploadUrl =
        typeof getPresignedUploadUrl === "function"
          ? await getPresignedUploadUrl({ key: s3Key, contentType, maxBytes, contentLength: Number(fileSizeBytes) })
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

  // POST /api/jobs/enqueue — Queue AI Clip Generator, rendering, or Video Editor export
  router.post("/enqueue", requireAuth(User), async (req, res, next) => {
    try {
      const { projectId, type, payload = {}, idempotencyKey } = req.body || {};
      const allowedTypes = ["ai_detect_clips", "render_clips", "edit_clip", "auto_captions"];
      if (!allowedTypes.includes(type)) {
        return res.status(400).json({ error: "This action is not supported. Please refresh and try again." });
      }

      const project = await Project.findOne({ _id: projectId, userId: req.authUser._id, deletedAt: null });
      if (!project) return res.status(404).json({ error: "Project not found." });

      const plan = normalizePlan(req.authUser.plan);
      const isAdmin = req.authUser.role === "admin";
      const effectivePlan = isAdmin && plan === "free" ? "agency" : plan;
      const limits = getPlanLimits(effectivePlan);

      if (!isAdmin && limits.monthlyProcessingMin <= 0) {
        return res.status(402).json({
          error: "An active paid plan is required to generate and export clips. Visit Plans & Billing to upgrade.",
        });
      }

      // Auto-reset monthly usage counter when crossing into a new calendar month
      const now = new Date();
      const lastReset = req.authUser.lastUsageResetAt ? new Date(req.authUser.lastUsageResetAt) : null;
      if (!lastReset || lastReset.getUTCFullYear() !== now.getUTCFullYear() || lastReset.getUTCMonth() !== now.getUTCMonth()) {
        req.authUser.processingMinutesUsedMonth = 0;
        req.authUser.lastUsageResetAt = now;
        await User.updateOne(
          { _id: req.authUser._id },
          { $set: { processingMinutesUsedMonth: 0, lastUsageResetAt: now } }
        );
      }

      // Atomic monthly quota reservation prevents parallel enqueue race conditions
      const estimatedMinutes = Math.max(1, Math.ceil(Number(project.source?.durationSec || 0) / 60));
      let reservedMinutes = 0;
      if (!isAdmin) {
        if (typeof User.findOneAndUpdate === "function") {
          const reservedUser = await User.findOneAndUpdate(
            {
              _id: req.authUser._id,
              $or: [
                { processingMinutesUsedMonth: { $lte: limits.monthlyProcessingMin - estimatedMinutes } },
                { processingMinutesUsedMonth: { $exists: false } },
              ],
            },
            { $inc: { processingMinutesUsedMonth: estimatedMinutes } },
            { new: true }
          );
          if (!reservedUser) {
            return res.status(402).json({
              error: `You have reached your monthly limit of ${limits.monthlyProcessingMin} processing minutes on the ${limits.label} plan.`,
            });
          }
          reservedMinutes = estimatedMinutes;
        } else if ((req.authUser.processingMinutesUsedMonth || 0) >= limits.monthlyProcessingMin) {
          return res.status(402).json({
            error: `You have reached your monthly limit of ${limits.monthlyProcessingMin} processing minutes on the ${limits.label} plan.`,
          });
        }
      }

      let job, deduplicated;
      try {
        ({ job, deduplicated } = await enqueueJob({
          JobQueue,
          User,
          user: { ...req.authUser.toObject?.(), _id: req.authUser._id, email: req.authUser.email, plan: effectivePlan },
          projectId: project._id,
          type,
          payload: {
            ...payload,
            source: project.source,
            brandKitId: project.brandKitId,
            watermark: limits.watermark,
            maxExportQuality: limits.maxExportQuality,
            _reservedMinutes: reservedMinutes,
          },
          idempotencyKey,
        }));
      } catch (enqErr) {
        if (reservedMinutes > 0 && typeof User.updateOne === "function") {
          await User.updateOne(
            { _id: req.authUser._id, processingMinutesUsedMonth: { $gte: reservedMinutes } },
            { $inc: { processingMinutesUsedMonth: -reservedMinutes } }
          ).catch(() => {});
        }
        throw enqErr;
      }

      // If deduplicated, refund the extra reservation from this duplicate call
      if (deduplicated && reservedMinutes > 0 && typeof User.updateOne === "function") {
        await User.updateOne(
          { _id: req.authUser._id, processingMinutesUsedMonth: { $gte: reservedMinutes } },
          { $inc: { processingMinutesUsedMonth: -reservedMinutes } }
        ).catch(() => {});
      }

      project.status = "queued";
      project.latestQueueJobId = job._id;
      await project.save();

      return res.status(deduplicated ? 200 : 202).json({ job, deduplicated });
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ error: sanitizeUserError(err.message, "job"), code: err.code });
      }
      return next(err);
    }
  });

  // GET /api/jobs/:jobId — Live job status for Creator Dashboard (sanitized for non-admins)
  router.get("/:jobId", requireAuth(User), async (req, res, next) => {
    try {
      const job = await JobQueue.findOne({ jobId: req.params.jobId, userId: req.authUser._id }).lean();
      if (!job) return res.status(404).json({ error: "Job not found." });

      const isAdmin = req.authUser.role === "admin";
      const rawErr = job.lastError || job.error || "";
      if (rawErr) {
        job.userError = sanitizeUserError(rawErr, "job");
      }
      if (!isAdmin) {
        if (job.error) job.error = sanitizeUserError(job.error, "job");
        if (job.lastError) job.lastError = sanitizeUserError(job.lastError, "job");
      }

      return res.json({ job });
    } catch (err) {
      return next(err);
    }
  });

  // ── Internal EC2 Worker Queue Endpoints ──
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
      const { workerId, result = {}, telemetry = {} } = req.body || {};
      const job = await completeJob({
        JobQueue,
        jobId: req.params.jobId,
        workerId,
        result,
        telemetry,
      });
      if (!job) return res.status(404).json({ error: "Active job lease not found." });

      let savedClipJobId = null;
      const renderedClips =
        Array.isArray(result.clips) && result.clips.length > 0
          ? result.clips
          : result.clip && (result.clip.s3Key || result.clip.url)
            ? [
                {
                  title: job.payload?.clipTitle ? `${job.payload.clipTitle} (Edited)` : "Edited Clip",
                  duration: Number(result.clip.duration || 0),
                  url: result.clip.url || "",
                  s3Key: result.clip.s3Key || "",
                  sourceKey: job.payload?.sourceKey || "",
                },
              ]
            : [];
      if (ClipJob && renderedClips.length > 0) {
        const clipJob = await ClipJob.create({
          userEmail: job.userEmail,
          projectId: job.projectId || null,
          ytUrl: job.payload?.youtubeUrl || job.payload?.source?.youtubeUrl || "",
          ytTitle: result.videoTitle || job.payload?.source?.originalFilename || "AI Clip Generator",
          sourceType: job.payload?.sourceType || job.payload?.source?.type || "youtube",
          watermark: Boolean(job.payload?.watermark),
          clips: renderedClips.map((c) => ({
            title: c.title || "AI Clip",
            reason: c.reason || "",
            duration: Number(c.duration || 0),
            url: c.url || "",
            s3Key: c.s3Key || c.key || "",
            sourceKey: c.sourceKey || "",
            status: "rendered",
            score: c.score ?? null,
            hook: c.hook || "",
            description: c.description || "",
            hashtags: Array.isArray(c.hashtags) ? c.hashtags : [],
          })),
        });
        savedClipJobId = clipJob._id;
      }

      const billedMinutes = Math.max(
        renderedClips.length > 0 ? 1 : 0,
        Math.ceil((Number(telemetry.videoDurationSec) || 0) / 60)
      );

      const reservedMinutes = Number(job.payload?._reservedMinutes || 0);
      const deltaMinutes = billedMinutes - reservedMinutes;
      if (job.userId) {
        if (deltaMinutes !== 0) {
          await User.updateOne(
            { _id: job.userId },
            { $inc: { processingMinutesUsedMonth: deltaMinutes } }
          );
        }
        await User.updateOne(
          { _id: job.userId, activeJobsCount: { $gt: 0 } },
          { $inc: { activeJobsCount: -1 } }
        );
      }

      if (job.projectId) {
        const projectUpdate = {
          $set: { status: "ready" },
          $inc: {
            "usage.clipsGenerated": renderedClips.length,
            "usage.processingMinutes": billedMinutes,
            "usage.estimatedAiCostUsd": Number(telemetry.estimatedAiCostUsd || 0),
          },
        };
        if (savedClipJobId) {
          projectUpdate.$push = { clipJobIds: savedClipJobId };
        }
        await Project.updateOne({ _id: job.projectId }, projectUpdate);
      }

      return res.json({ ok: true, job, savedClipJobId });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/worker/:jobId/fail", requireInternalWorker, async (req, res, next) => {
    try {
      const { workerId, errorMessage, fatal = false } = req.body || {};
      const job = await failJob({
        JobQueue,
        jobId: req.params.jobId,
        workerId,
        errorMessage,
        fatal: Boolean(fatal),
      });
      if (!job) return res.status(404).json({ error: "Active job lease not found." });

      await recordErrorEvent({
        ErrorEvent,
        source: "worker",
        route: `/api/jobs/worker/${req.params.jobId}/fail`,
        method: "POST",
        statusCode: 500,
        userEmail: job.userEmail || "",
        technicalMessage: String(errorMessage || "Worker processing failed"),
        userMessage: sanitizeUserError(errorMessage, "job"),
      });

      if (job.status === "failed") {
        if (job.projectId) {
          await Project.updateOne({ _id: job.projectId }, { $set: { status: "failed" } });
        }
        if (job.userId) {
          const reservedMinutes = Number(job.payload?._reservedMinutes || 0);
          if (reservedMinutes > 0) {
            await User.updateOne(
              { _id: job.userId, processingMinutesUsedMonth: { $gte: reservedMinutes } },
              { $inc: { processingMinutesUsedMonth: -reservedMinutes } }
            ).catch(() => {});
          }
          await User.updateOne(
            { _id: job.userId, activeJobsCount: { $gt: 0 } },
            { $inc: { activeJobsCount: -1 } }
          ).catch(() => {});
        }
      }
      return res.json({ ok: true, status: job.status, nextRetryAt: job.nextRetryAt });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createJobsRouter;
