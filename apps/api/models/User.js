const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailIdentity: { type: String, index: true, sparse: true },
    name: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: "" },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      index: true,
    },

    // Hybrid Auth: Google OAuth + Email/Password with OTP verification
    authProviders: {
      type: [String],
      enum: ["google", "password"],
      default: ["google"],
    },
    googleId: { type: String, default: null, index: true, sparse: true },
    passwordHash: { type: String, default: null, select: false },
    emailVerified: { type: Boolean, default: false },
    otpHash: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },

    // ContentOS Plans ("starter" retained as backward-compatible alias for "creator")
    plan: {
      type: String,
      enum: ["free", "creator", "starter", "pro", "agency"],
      default: "free",
    },
    planExpiresAt: { type: Date, default: null },
    lastPaidPlan: { type: String, enum: ["creator", "starter", "pro", "agency", null], default: null },
    billingCycle: { type: String, enum: ["monthly", "yearly", "manual", null], default: null },
    billingProvider: { type: String, enum: ["razorpay", "stripe", "manual", null], default: null },
    stripeCustomerId: { type: String, default: null, index: true, sparse: true },
    currencyPreference: { type: String, enum: ["INR", "USD"], default: "INR" },

    isSuspended: { type: Boolean, default: false, index: true },
    marketingOptOut: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: null },

    // Legacy Reelscribe counters (kept for seamless data migration)
    clipsUsedToday: { type: Number, default: 0, min: 0 },
    clipsUsedMonth: { type: Number, default: 0, min: 0 },
    lastClipDate: { type: Date, default: null },

    // ContentOS granular resource counters
    processingMinutesUsedMonth: { type: Number, default: 0, min: 0 },
    processingMinutesUsedToday: { type: Number, default: 0, min: 0 },
    storageBytesUsed: { type: Number, default: 0, min: 0 },
    usageMonthKey: { type: String, default: "" }, // e.g. "2026-12"
    lastUsageResetAt: { type: Date, default: null },
    activeJobsCount: { type: Number, default: 0, min: 0 },

    referralCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    referredBy: { type: String, default: null, uppercase: true, trim: true },
    referralCuts: { type: Number, default: 0, min: 0 },
    referralsCount: { type: Number, default: 0, min: 0 },

    usage: { type: mongoose.Schema.Types.Mixed, default: {} },

    signupIpHash: { type: String, default: null, index: true },
    signupUaHash: { type: String, default: null },
    lastSeenIpHash: { type: String, default: null },
    lastSeenUaHash: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model("User", UserSchema);
