const mongoose = require("mongoose");

const JobQueueSchema = new mongoose.Schema(
  {
    jobId: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: ["ai_detect_clips", "render_clips", "edit_clip", "auto_captions", "cleanup_project_assets"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    priority: { type: Number, default: 5, min: 1, max: 10 }, // 1 = highest (Agency), 10 = lowest (Free)

    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null, index: true },

    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    result: { type: mongoose.Schema.Types.Mixed, default: null },

    stage: { type: String, default: "queued" }, // queued | downloading | speech_recognition | analyzing | rendering | uploading | done
    progressPct: { type: Number, default: 0, min: 0, max: 100 },
    totalClips: { type: Number, default: 0, min: 0 },
    completedClips: { type: Number, default: 0, min: 0 },

    // Concurrency, leasing & retry controls
    workerId: { type: String, default: null, index: true },
    attempts: { type: Number, default: 0, min: 0 },
    maxAttempts: { type: Number, default: 3, min: 1 },
    timeoutMs: { type: Number, default: 25 * 60 * 1000 }, // 25 min default for long videos
    leaseExpiresAt: { type: Date, default: null, index: true },
    nextRetryAt: { type: Date, default: null, index: true },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    lastError: { type: String, default: "" },
    idempotencyKey: { type: String, default: undefined },

    // Cost & performance telemetry for Admin Dashboard
    telemetry: {
      videoDurationSec: { type: Number, default: 0, min: 0 },
      processingMs: { type: Number, default: 0, min: 0 },
      estimatedAiCostUsd: { type: Number, default: 0, min: 0 },
      estimatedRenderCostUsd: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

JobQueueSchema.index({ status: 1, nextRetryAt: 1, priority: 1, createdAt: 1 });
JobQueueSchema.index({ userId: 1, status: 1 });
JobQueueSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.models.JobQueue || mongoose.model("JobQueue", JobQueueSchema);
