const crypto = require('crypto');
const express = require('express');
const Customer = require('../models/Customer');
const Expense = require('../models/Expense');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const Sale = require('../models/Sale');
const ServiceJob = require('../models/ServiceJob');
const Supplier = require('../models/Supplier');
const User = require('../models/User');
const authenticate = require('../middleware/authenticate');
const { createToken, hashPassword, verifyPassword } = require('../utils/auth');

const router = express.Router();

const route = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

const asNumber = (value, label, { min = 0, integer = false } = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || (integer && !Number.isInteger(number))) {
    fail(400, `${label} must be ${integer ? 'a whole number' : 'a valid number'} of at least ${min}.`);
  }
  return number;
};

const makeReference = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

const listHistory = async (Model, req, searchFields) => {
  const page = asNumber(req.query.page || 1, 'Page', { min: 1, integer: true });
  const limit = Math.min(asNumber(req.query.limit || 50, 'Limit', { min: 1, integer: true }), 100);
  const search = String(req.query.search || '').trim().slice(0, 100);
  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = search
    ? { $or: searchFields.map((field) => ({ [field]: { $regex: escapedSearch, $options: 'i' } })) }
    : {};
  const [records, total] = await Promise.all([
    Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Model.countDocuments(filter),
  ]);

  return {
    records,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const serializeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  upiId: user.upiId || '',
  upiHandle: user.upiHandle || '',
  address: user.address || '',
});

router.get('/auth/status', route(async (_req, res) => {
  const setupComplete = (await User.exists()) !== null;
  res.json({ setupComplete });
}));

router.post('/auth/setup', route(async (req, res) => {
  if (await User.exists()) fail(409, 'Shop admin is already set up. Please sign in.');
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2) fail(400, 'Enter your name (at least 2 characters).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
  if (password.length < 8) fail(400, 'Password must be at least 8 characters.');

  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  res.status(201).json({
    token: createToken(user.id, user.tokenVersion),
    user: serializeUser(user),
  });
}));

router.post('/auth/login', route(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    fail(401, 'Email or password is incorrect.');
  }

  res.json({
    token: createToken(user.id, user.tokenVersion),
    user: serializeUser(user),
  });
}));

router.use(authenticate);

router.get('/auth/me', route(async (req, res) => {
  const user = await User.findById(req.userId).select('name email phone upiId upiHandle address');
  if (!user) fail(401, 'Your account could not be found. Please sign in again.');
  res.json({ user: serializeUser(user) });
}));

router.patch('/auth/profile', route(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const upiId = String(req.body.upiId || '').trim().toLowerCase();
  const upiHandle = String(req.body.upiHandle || '').trim().replace(/^@/, '').toLowerCase();
  const address = String(req.body.address || '').trim();

  if (name.length < 2 || name.length > 100) fail(400, 'Name must be between 2 and 100 characters.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
  if (phone && !/^\+?[\d\s()-]{7,20}$/.test(phone)) fail(400, 'Enter a valid phone number.');
  if (upiId && !/^[a-zA-Z0-9][a-zA-Z0-9._-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(upiId)) {
    fail(400, 'Enter a valid UPI ID, such as name@bank.');
  }
  if (upiHandle && !/^[a-zA-Z0-9][a-zA-Z0-9.-]{1,39}$/.test(upiHandle)) {
    fail(400, 'Enter a valid UPI handle without the @ symbol.');
  }
  if (address.length > 500) fail(400, 'Address must be 500 characters or fewer.');

  const user = await User.findById(req.userId);
  if (!user) fail(401, 'Your account could not be found. Please sign in again.');
  if (await User.exists({ email, _id: { $ne: user._id } })) {
    fail(409, 'That email address is already in use.');
  }

  user.name = name;
  user.email = email;
  user.phone = phone;
  user.upiId = upiId;
  user.upiHandle = upiHandle;
  user.address = address;
  await user.save();

  res.json({ user: serializeUser(user) });
}));

router.patch('/auth/password', route(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const confirmPassword = String(req.body.confirmPassword || '');

  if (!currentPassword) fail(400, 'Enter your current password.');
  if (newPassword.length < 8) fail(400, 'New password must be at least 8 characters.');
  if (newPassword !== confirmPassword) fail(400, 'New password and confirmation do not match.');

  const user = await User.findById(req.userId);
  if (!user) fail(401, 'Your account could not be found. Please sign in again.');
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    fail(400, 'Current password is incorrect.');
  }
  if (await verifyPassword(newPassword, user.passwordHash)) {
    fail(400, 'Choose a password different from your current password.');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.json({
    message: 'Password changed successfully.',
    token: createToken(user.id, user.tokenVersion),
  });
}));

router.get('/dashboard', route(async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [productCount, lowStock, sales, monthlySales, monthlyExpenses, serviceCount, recentSales] =
    await Promise.all([
      Product.countDocuments(),
      Product.find({ $expr: { $lte: ['$stock', '$reorderLevel'] } })
        .sort({ stock: 1 })
        .limit(6)
        .select('name sku stock reorderLevel sellingPrice category'),
      Sale.aggregate([
        { $match: { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) } } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Expense.aggregate([
        { $match: { spentAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      ServiceJob.countDocuments({ status: { $ne: 'Completed' } }),
      Sale.find().sort({ createdAt: -1 }).limit(6).select('invoiceNo customerName total paymentMethod createdAt'),
    ]);

  res.json({
    metrics: {
      productCount,
      lowStockCount: await Product.countDocuments({ $expr: { $lte: ['$stock', '$reorderLevel'] } }),
      todayRevenue: sales[0]?.total || 0,
      todaySaleCount: sales[0]?.count || 0,
      monthRevenue: monthlySales[0]?.total || 0,
      monthExpenses: monthlyExpenses[0]?.total || 0,
      openServiceJobs: serviceCount,
    },
    lowStock,
    recentSales,
  });
}));

router.get('/products', route(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['name', 'sku', 'brand', 'category'].map((field) => ({
      [field]: { $regex: escaped, $options: 'i' },
    }));
  }
  if (req.query.lowStock === 'true') filter.$expr = { $lte: ['$stock', '$reorderLevel'] };
  res.json({ products: await Product.find(filter).sort({ updatedAt: -1 }).limit(500) });
}));

router.post('/products', route(async (req, res) => {
  const { name, sku, category, brand, description } = req.body;
  if (!String(name || '').trim() || !String(sku || '').trim() || !String(category || '').trim()) {
    fail(400, 'Product name, SKU, and category are required.');
  }
  const product = await Product.create({
    name,
    sku,
    category,
    brand,
    description,
    costPrice: asNumber(req.body.costPrice, 'Cost price'),
    sellingPrice: asNumber(req.body.sellingPrice, 'Selling price'),
    stock: asNumber(req.body.stock, 'Stock', { integer: true }),
    reorderLevel: asNumber(req.body.reorderLevel ?? 3, 'Low stock alert', { integer: true }),
    warrantyMonths: asNumber(req.body.warrantyMonths ?? 0, 'Warranty months', { integer: true }),
  });
  res.status(201).json({ product });
}));

router.put('/products/:id', route(async (req, res) => {
  const updates = {};
  for (const field of ['name', 'sku', 'category', 'brand', 'description']) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  for (const field of ['costPrice', 'sellingPrice', 'stock', 'reorderLevel', 'warrantyMonths']) {
    if (req.body[field] !== undefined) {
      updates[field] = asNumber(req.body[field], field, {
        integer: ['stock', 'reorderLevel', 'warrantyMonths'].includes(field),
      });
    }
  }
  const product = await Product.findByIdAndUpdate(req.params.id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!product) fail(404, 'Product not found.');
  res.json({ product });
}));

router.delete('/products/:id', route(async (req, res) => {
  const productId = req.params.id;
  const [saleUse, purchaseUse, serviceUse] = await Promise.all([
    Sale.exists({ 'items.productId': productId }),
    Purchase.exists({ 'items.productId': productId }),
    ServiceJob.exists({ productId }),
  ]);
  if (saleUse || purchaseUse || serviceUse) {
    fail(409, 'This product has transaction history and cannot be deleted. Set its stock to zero instead.');
  }
  const product = await Product.findByIdAndDelete(productId);
  if (!product) fail(404, 'Product not found.');
  res.json({ success: true });
}));

const listRecords = (Model) => route(async (_req, res) => {
  const key = Model === Customer ? 'customers' : 'suppliers';
  res.json({ [key]: await Model.find().sort({ createdAt: -1 }).limit(500) });
});

const createContact = (Model, label) => route(async (req, res) => {
  const { name, phone, email, address } = req.body;
  if (!String(name || '').trim()) fail(400, `${label} name is required.`);
  const record = await Model.create({ name, phone, email, address });
  res.status(201).json({ [label.toLowerCase()]: record });
});

router.get('/customers', listRecords(Customer));
router.post('/customers', createContact(Customer, 'Customer'));
router.delete('/customers/:id', route(async (req, res) => {
  const record = await Customer.findByIdAndDelete(req.params.id);
  if (!record) fail(404, 'Customer not found.');
  res.json({ success: true });
}));

router.get('/suppliers', listRecords(Supplier));
router.post('/suppliers', createContact(Supplier, 'Supplier'));
router.delete('/suppliers/:id', route(async (req, res) => {
  const record = await Supplier.findByIdAndDelete(req.params.id);
  if (!record) fail(404, 'Supplier not found.');
  res.json({ success: true });
}));

router.get('/sales', route(async (req, res) => {
  const { records: sales, pagination } = await listHistory(
    Sale,
    req,
    ['invoiceNo', 'customerName', 'customerPhone', 'paymentMethod', 'items.name']
  );
  res.json({ sales, pagination });
}));

router.post('/sales', route(async (req, res) => {
  const { items, customerId, discount = 0, paymentMethod = 'Cash' } = req.body;
  if (!Array.isArray(items) || items.length === 0) fail(400, 'Add at least one product to the sale.');
  if (!['Cash', 'UPI', 'Card', 'Bank transfer'].includes(paymentMethod)) {
    fail(400, 'Choose a valid payment method.');
  }
  const discountAmount = asNumber(discount, 'Discount');
  const customer = customerId ? await Customer.findById(customerId) : null;
  if (customerId && !customer) fail(404, 'Customer not found.');

  const saleItems = [];
  let subtotal = 0;
  for (const item of items) {
    const quantity = asNumber(item.quantity, 'Quantity', { min: 1, integer: true });
    const product = await Product.findById(item.productId);
    if (!product) fail(404, 'A selected product could not be found.');
    if (product.stock < quantity) fail(409, `Not enough stock for ${product.name}.`);
    saleItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      quantity,
      unitPrice: product.sellingPrice,
      warrantyMonths: product.warrantyMonths,
    });
    subtotal += product.sellingPrice * quantity;
  }
  if (discountAmount > subtotal) fail(400, 'Discount cannot be greater than the sale subtotal.');

  const decremented = [];
  try {
    for (const item of saleItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { returnDocument: 'after' }
      );
      if (!updated) fail(409, `Not enough stock for ${item.name}.`);
      decremented.push(item);
    }
    const sale = await Sale.create({
      invoiceNo: makeReference('CE'),
      customerId: customer?.id || null,
      customerName: customer?.name || 'Walk-in customer',
      customerPhone: customer?.phone || '',
      items: saleItems,
      subtotal,
      discount: discountAmount,
      total: subtotal - discountAmount,
      paymentMethod,
    });
    return res.status(201).json({ sale });
  } catch (error) {
    await Promise.all(
      decremented.map((item) => Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } }))
    );
    throw error;
  }
}));

router.get('/purchases', route(async (req, res) => {
  const { records: purchases, pagination } = await listHistory(
    Purchase,
    req,
    ['referenceNo', 'supplierName', 'items.name']
  );
  res.json({ purchases, pagination });
}));

router.post('/purchases', route(async (req, res) => {
  const { items, supplierId } = req.body;
  if (!Array.isArray(items) || items.length === 0) fail(400, 'Add at least one product to the purchase.');
  const supplier = supplierId ? await Supplier.findById(supplierId) : null;
  if (supplierId && !supplier) fail(404, 'Supplier not found.');

  const purchaseItems = [];
  let total = 0;
  for (const item of items) {
    const quantity = asNumber(item.quantity, 'Quantity', { min: 1, integer: true });
    const unitCost = asNumber(item.unitCost, 'Unit cost');
    const product = await Product.findById(item.productId);
    if (!product) fail(404, 'A selected product could not be found.');
    purchaseItems.push({ productId: product.id, name: product.name, quantity, unitCost });
    total += quantity * unitCost;
  }

  const incremented = [];
  try {
    for (const item of purchaseItems) {
      await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
      incremented.push(item);
    }
    const purchase = await Purchase.create({
      referenceNo: makeReference('PO'),
      supplierId: supplier?.id || null,
      supplierName: supplier?.name || 'Unspecified supplier',
      items: purchaseItems,
      total,
    });
    return res.status(201).json({ purchase });
  } catch (error) {
    await Promise.all(
      incremented.map((item) => Product.updateOne({ _id: item.productId }, { $inc: { stock: -item.quantity } }))
    );
    throw error;
  }
}));

router.get('/service-jobs', route(async (_req, res) => {
  res.json({ jobs: await ServiceJob.find().sort({ createdAt: -1 }).limit(500) });
}));

router.post('/service-jobs', route(async (req, res) => {
  const { productId, customerName, customerPhone, productName, serialNumber, issue, warrantyClaim } = req.body;
  if (!customerName?.trim() || !customerPhone?.trim() || (!productId && !productName?.trim()) || !issue?.trim()) {
    fail(400, 'Customer, phone, product, and issue details are required.');
  }
  const product = productId ? await Product.findById(productId) : null;
  if (productId && !product) fail(404, 'Selected product was not found.');
  const job = await ServiceJob.create({
    jobNo: makeReference('SRV'),
    productId: product?.id || null,
    customerName,
    customerPhone,
    productName: product?.name || productName,
    serialNumber,
    issue,
    warrantyClaim: Boolean(warrantyClaim),
    estimatedCost: asNumber(req.body.estimatedCost || 0, 'Estimated cost'),
  });
  res.status(201).json({ job });
}));

router.patch('/service-jobs/:id', route(async (req, res) => {
  const allowedStatuses = ['Received', 'In progress', 'Ready for pickup', 'Completed'];
  if (!allowedStatuses.includes(req.body.status)) fail(400, 'Choose a valid service status.');
  const job = await ServiceJob.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!job) fail(404, 'Service job not found.');
  res.json({ job });
}));

router.get('/expenses', route(async (_req, res) => {
  res.json({ expenses: await Expense.find().sort({ spentAt: -1 }).limit(500) });
}));

router.post('/expenses', route(async (req, res) => {
  const { title, category, note, spentAt } = req.body;
  if (!String(title || '').trim() || !String(category || '').trim()) {
    fail(400, 'Expense title and category are required.');
  }
  const expense = await Expense.create({
    title,
    category,
    note,
    amount: asNumber(req.body.amount, 'Amount', { min: 0.01 }),
    spentAt: spentAt ? new Date(spentAt) : new Date(),
  });
  res.status(201).json({ expense });
}));

router.delete('/expenses/:id', route(async (req, res) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) fail(404, 'Expense not found.');
  res.json({ success: true });
}));

router.get('/reports', route(async (_req, res) => {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const [salesByDay, categoryStock, topProducts, totals] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: '$category',
          quantity: { $sum: '$stock' },
          value: { $sum: { $multiply: ['$stock', '$costPrice'] } },
        },
      },
      { $sort: { value: -1 } },
    ]),
    Sale.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Promise.all([
      Sale.aggregate([
        { $match: { createdAt: { $gte: start } } },
        { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { spentAt: { $gte: start } } },
        { $group: { _id: null, expenses: { $sum: '$amount' } } },
      ]),
    ]),
  ]);

  res.json({
    salesByDay,
    categoryStock,
    topProducts,
    totals: {
      revenue: totals[0][0]?.revenue || 0,
      orders: totals[0][0]?.count || 0,
      expenses: totals[1][0]?.expenses || 0,
    },
  });
}));

module.exports = router;
