const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
  {
    referenceNo: { type: String, required: true, unique: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplierName: { type: String, trim: true, default: 'Unspecified supplier' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        quantity: { type: Number, min: 1, required: true },
        unitCost: { type: Number, min: 0, required: true },
      },
    ],
    total: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Purchase', purchaseSchema);
