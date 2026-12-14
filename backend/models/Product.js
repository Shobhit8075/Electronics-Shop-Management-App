const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopUser', required: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    sku: { type: String, required: true, trim: true, uppercase: true },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    brand: { type: String, trim: true, maxlength: 80, default: '' },
    costPrice: { type: Number, min: 0, required: true },
    sellingPrice: { type: Number, min: 0, required: true },
    stock: { type: Number, min: 0, required: true, default: 0 },
    reorderLevel: { type: Number, min: 0, required: true, default: 3 },
    warrantyMonths: { type: Number, min: 0, required: true, default: 0 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

productSchema.index({ userId: 1, sku: 1 }, { unique: true });

module.exports = mongoose.model('Product', productSchema);
