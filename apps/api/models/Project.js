const mongoose = require("mongoose");

const ExportHistorySchema = new mongoose.Schema(
  {
    clipId: { type: String, default: "" },
    title: { type: String, default: "" },
    aspectRatio: { type: String, enum: ["9:16", "1:1", "4:5", "16:9"], default: "9:16" },
    quality: { type: String, enum: ["720p", "1080p"], default: "1080p" },
    s3Key: { type: String, default: "" },
    fileSizeBytes: { type: Number, default: 0, min: 0 },
    burnedCaptions: { type: Boolean, default: true },
    brandKitId: { type: mongoose.Schema.Types.ObjectId, ref: "BrandKit", default: null },
    exportedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ProjectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },

    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    folder: { type: String, default: "General", trim: true, maxlength: 60, index: true },
    tags: { type: [String], default: [] },

    status: {
      type: String,
      enum: ["draft", "uploading", "queued", "processing", "ready", "failed", "archived"],
      default: "draft",
      index: true,
    },

    source: {
      type: {
        type: String,
        enum: ["upload", "youtube"],
        default: "upload",
      },
      originalFilename: { type: String, default: "" },
      s3Key: { type: String, default: "" },
      youtubeUrl: { type: String, default: "" },
      durationSec: { type: Number, default: 0, min: 0 },
      fileSizeBytes: { type: Number, default: 0, min: 0 },
      mimeType: { type: String, default: "" },
      thumbnailS3Key: { type: String, default: "" },
    },

    // Internal-only speech recognition metadata (never exposed as a standalone Transcript page).
    internalSpeech: {
      language: { type: String, default: "auto" },
      wordTimingsS3Key: { type: String, default: "" },
      processedAt: { type: Date, default: null },
    },

    brandKitId: { type: mongoose.Schema.Types.ObjectId, ref: "BrandKit", default: null },
    defaultCaptionSettings: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Links to Reelscribe-compatible ClipJob documents & active queue jobs
    clipJobIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "ClipJob" }],
    latestQueueJobId: { type: mongoose.Schema.Types.ObjectId, ref: "JobQueue", default: null },

    exportHistory: { type: [ExportHistorySchema], default: [] },

    usage: {
      clipsGenerated: { type: Number, default: 0, min: 0 },
      exportsCount: { type: Number, default: 0, min: 0 },
      processingMinutes: { type: Number, default: 0, min: 0 },
      storageBytes: { type: Number, default: 0, min: 0 },
      estimatedAiCostUsd: { type: Number, default: 0, min: 0 },
    },

    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

ProjectSchema.index({ userId: 1, deletedAt: 1, updatedAt: -1 });
ProjectSchema.index({ userId: 1, folder: 1, status: 1 });
ProjectSchema.index({ title: "text", tags: "text" });

module.exports = mongoose.models.Project || mongoose.model("Project", ProjectSchema);
