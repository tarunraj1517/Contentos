const mongoose = require("mongoose");

const ErrorEventSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ["api", "worker", "client", "billing"], default: "api", index: true },
    route: { type: String, default: "" },
    method: { type: String, default: "" },
    statusCode: { type: Number, default: 500 },
    userEmail: { type: String, default: "", lowercase: true, trim: true },
    technicalMessage: { type: String, required: true, maxlength: 4000 },
    userMessage: { type: String, default: "", maxlength: 500 },
    stack: { type: String, default: "", maxlength: 4000 },
    resolved: { type: Boolean, default: false, index: true },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ErrorEventSchema.index({ createdAt: -1 });

module.exports = mongoose.models.ErrorEvent || mongoose.model("ErrorEvent", ErrorEventSchema);
