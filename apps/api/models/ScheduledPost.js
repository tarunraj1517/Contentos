const mongoose = require("mongoose");

const ScheduledPostSchema = new mongoose.Schema(
  {
    userEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    title: { type: String, default: "", maxlength: 140 },
    historyId: { type: String, default: "" },
    clipIndex: { type: Number, default: 0, min: 0 },
    clipTitle: { type: String, default: "" },
    clipUrl: { type: String, default: "" },
    platform: {
      type: String,
      enum: ["youtube", "instagram", "tiktok", "x", "linkedin", "facebook"],
      default: "instagram",
    },
    caption: { type: String, default: "", maxlength: 2200 },
    scheduledFor: { type: Date, default: Date.now, index: true },
    scheduledAt: { type: Date, default: null },
    clipExpiresAt: { type: Date, default: null },
    remindEmail: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["idea", "draft", "editing", "ready", "scheduled", "published", "reminded", "cancelled", "failed"],
      default: "scheduled",
      index: true,
    },
    remindedAt: { type: Date, default: null },
    error: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.models.ScheduledPost || mongoose.model("ScheduledPost", ScheduledPostSchema);
