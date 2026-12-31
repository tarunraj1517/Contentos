const mongoose = require('mongoose');

const CouponReservationSchema = new mongoose.Schema({
  reservationId: { type: String, required: true, unique: true, index: true },
  orderId: { type: String, default: null, unique: true, sparse: true, index: true },
  code: { type: String, required: true, index: true, uppercase: true, trim: true },
  email: { type: String, required: true, index: true, lowercase: true, trim: true },
  plan: { type: String, required: true },
  status: { type: String, enum: ['reserved', 'redeemed', 'released', 'expired'], default: 'reserved', index: true },
  singleUseKey: { type: String, default: null, unique: true, sparse: true },
  expiresAt: { type: Date, required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.models.CouponReservation || mongoose.model('CouponReservation', CouponReservationSchema);
