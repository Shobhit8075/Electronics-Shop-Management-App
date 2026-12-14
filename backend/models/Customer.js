const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopUser', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, lowercase: true, trim: true, maxlength: 160, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

customerSchema.index({ userId: 1, phone: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Customer', customerSchema);
