const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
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

module.exports = mongoose.model('Product', productSchema);
