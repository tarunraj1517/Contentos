const mongoose = require("mongoose");

const ClipItemSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
    reason: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    url: { type: String, default: "" },
    s3Key: { type: String, default: "" },
    status: { type: String, enum: ["rendered", "review", "rendering", "error"], default: "rendered" },
    lines: { type: mongoose.Schema.Types.Mixed, default: null },
    renderError: { type: String, default: "" },
    renderStartedAt: { type: Date, default: null },
    favorite: { type: Boolean, default: false },
    downloaded: { type: Boolean, default: false },
    downloadedAt: { type: Date, default: null },
    deleted: { type: Boolean, default: false },
    score: { type: Number, default: null, min: 0, max: 100 },
    scoreNote: { type: String, default: "" },
    hook: { type: String, default: "" },
    description: { type: String, default: "" },
    hashtags: { type: [String], default: [] },
    sourceKey: { type: String, default: "" },
    editedFrom: { type: String, default: "" },
    captionSettings: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const ClipJobSchema = new mongoose.Schema(
  {
    userEmail: { type: String, required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null, index: true },
    ytUrl: { type: String, default: "" },
    ytTitle: { type: String, default: "" },
    sourceType: { type: String, enum: ["youtube", "instagram", "upload"], default: "youtube" },
    captionSettings: { type: mongoose.Schema.Types.Mixed, default: null },
    clips: { type: [ClipItemSchema], default: [] },
    review: { type: Boolean, default: false },
    watermark: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ClipJobSchema.index({ userEmail: 1, createdAt: -1 });
ClipJobSchema.index({ "clips.s3Key": 1 });

module.exports = mongoose.models.ClipJob || mongoose.model("ClipJob", ClipJobSchema);
