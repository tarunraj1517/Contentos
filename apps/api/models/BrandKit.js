const mongoose = require("mongoose");

// ContentOS Brand Studio: supports multiple reusable Brand Kits per user/channel.
const BrandKitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    brandName: { type: String, required: true, trim: true, maxlength: 80 },
    handle: { type: String, default: "", trim: true, maxlength: 50 },
    primaryColor: { type: String, default: "#1D4ED8" },
    secondaryColor: { type: String, default: "#F59E0B" },
    fontName: { type: String, default: "Plus Jakarta Sans" },
    logoUrl: { type: String, default: "" },
    logoKey: { type: String, default: "" },
    logoPosition: {
      type: String,
      enum: ["top-left", "top-right", "bottom-left", "bottom-right"],
      default: "top-right",
    },
    logoEnabled: { type: Boolean, default: true },
    defaultAspectRatio: {
      type: String,
      enum: ["9:16", "1:1", "4:5", "16:9"],
      default: "9:16",
    },
    captionPreset: {
      type: String,
      enum: ["bold-highlight", "clean-box", "editorial-minimal", "karaoke-pop"],
      default: "bold-highlight",
    },
    watermarkText: { type: String, default: "", maxlength: 60 },
    outroText: { type: String, default: "", maxlength: 100 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BrandKitSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.models.BrandKit || mongoose.model("BrandKit", BrandKitSchema);
