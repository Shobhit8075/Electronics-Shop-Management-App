const mongoose = require('mongoose');

const authChallengeSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ['reset-password'], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

authChallengeSchema.index({ email: 1, purpose: 1 }, { unique: true });

module.exports = mongoose.model('AuthChallenge', authChallengeSchema);