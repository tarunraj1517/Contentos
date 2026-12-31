const mongoose = require("mongoose");
const YouTubeConnectionSchema = new mongoose.Schema({
  userEmail: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  channelId: { type: String, default: "" },
  channelTitle: { type: String, default: "" },
  refreshTokenEncrypted: { type: String, default: "" },
  accessTokenEncrypted: { type: String, default: "" },
  expiryDate: { type: Date, default: null },
}, { timestamps: true });
module.exports = mongoose.models.YouTubeConnection || mongoose.model("YouTubeConnection", YouTubeConnectionSchema);
