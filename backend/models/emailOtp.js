const mongoose = require("mongoose");

const EmailOtpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  otpHash: { type: String, default: null },
  expiresAt: { type: Date, default: null },
  attempts: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  verificationToken: { type: String, default: null },
  tokenExpiresAt: { type: Date, default: null },
  lastSentAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model("EmailOtp", EmailOtpSchema);

