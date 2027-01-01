const mongoose = require("mongoose");

const PaymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    provider: { type: String, enum: ["razorpay", "stripe"], default: "razorpay", index: true },
    plan: { type: String, enum: ["creator", "starter", "pro", "agency"], required: true },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "monthly", required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    originalAmount: { type: Number, default: null, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: null, uppercase: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "paid", "fulfilled", "failed", "refunded"],
      default: "pending",
      index: true,
    },
    fulfillmentStatus: { type: String, enum: ["pending", "fulfilled"], default: "pending", index: true },
    planExpiresAt: { type: Date, default: null },
    fulfilledAt: { type: Date, default: null },

    razorpayOrderId: { type: String, default: null, unique: true, sparse: true, index: true },
    razorpayPaymentId: { type: String, default: null, index: true },
    providerOrderId: { type: String, default: null, unique: true, sparse: true, index: true },
    providerPaymentId: { type: String, default: null, unique: true, sparse: true, index: true },
  },
  { timestamps: true }
);

PaymentSchema.index({ userEmail: 1, createdAt: -1 });

module.exports = mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);
