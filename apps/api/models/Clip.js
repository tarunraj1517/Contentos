const mongoose = require("mongoose");

const ClipItemSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
    reason: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    // Empty until the clip is rendered (review mode creates the candidates first, then renders the ones the user picks).
    url: { type: String, default: "" },
    s3Key: { type: String, default: "" },
    status: { type: String, enum: ["rendered", "review", "rendering", "error"], default: "rendered" },
    lines: { type: mongoose.Schema.Types.Mixed, default: null },   // editable caption lines [{i,start,end,text}]
    renderError: { type: String, default: "" },
    renderStartedAt: { type: Date, default: null },
    downloaded: { type: Boolean, default: false },
    // Legacy download tracking fields retained for backwards-compatible records.
    // New downloads never trigger early deletion; normal retention cleanup applies.
    downloadedAt: { type: Date, default: null },
    deleted: { type: Boolean, default: false },

    // ── AI metadata (virality score, hook, hashtags) ──
    score: { type: Number, default: null, min: 0, max: 100 },
    scoreNote: { type: String, default: "" },
    hook: { type: String, default: "" },
    description: { type: String, default: "" },
    hashtags: { type: [String], default: [] },

    // ── Editor support ──
    // sourceKey = caption-free master kept by the render service so a clip can be
    // trimmed / re-captioned later. Optional: older clips don't have it.
    sourceKey: { type: String, default: "" },
    editedFrom: { type: String, default: "" },
    captionSettings: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const ClipJobSchema = new mongoose.Schema(
  {
    userEmail: { type: String, required: true },
    ytUrl: { type: String, default: "" },
    ytTitle: { type: String, default: "" },
    sourceType: { type: String, enum: ["youtube", "instagram", "upload"], default: "youtube" },
    captionSettings: { type: mongoose.Schema.Types.Mixed, default: null },
    clips: { type: [ClipItemSchema], default: [] },
    review: { type: Boolean, default: false },      // created by "review captions first" mode
    watermark: { type: Boolean, default: false },   // referral cuts carry the ReelScribe watermark
  },
  { timestamps: true }
);

// Fast per-user clip history queries (declared BEFORE compiling the model).
ClipJobSchema.index({ userEmail: 1, createdAt: -1 });
ClipJobSchema.index({ "clips.s3Key": 1 });

module.exports = mongoose.models.ClipJob || mongoose.model("ClipJob", ClipJobSchema);
