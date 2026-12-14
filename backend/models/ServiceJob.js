const mongoose = require('mongoose');

const serviceJobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopUser', required: true },
    jobNo: { type: String, required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    customerPhone: { type: String, required: true, trim: true, maxlength: 20 },
    productName: { type: String, required: true, trim: true, maxlength: 160 },
    serialNumber: { type: String, trim: true, maxlength: 100, default: '' },
    issue: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['Received', 'In progress', 'Ready for pickup', 'Completed'],
      default: 'Received',
    },
    estimatedCost: { type: Number, min: 0, default: 0 },
    warrantyClaim: { type: Boolean, default: false },
  },
  { timestamps: true }
);

serviceJobSchema.index({ userId: 1, jobNo: 1 }, { unique: true });

module.exports = mongoose.model('ServiceJob', serviceJobSchema);
