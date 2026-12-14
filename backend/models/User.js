const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true, default: '' },
    upiId: { type: String, trim: true, lowercase: true, default: '' },
    upiHandle: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '', maxlength: 500 },
    tokenVersion: { type: Number, default: 0 },
    accountKey: { type: String, unique: true, default: () => crypto.randomUUID() },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ShopUser', userSchema);
