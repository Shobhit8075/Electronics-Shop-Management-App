require('dotenv').config();
const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const apiRoutes = require('./routes/api');
const Customer = require('./models/Customer');
const Expense = require('./models/Expense');
const Product = require('./models/Product');
const Purchase = require('./models/Purchase');
const Sale = require('./models/Sale');
const ServiceJob = require('./models/ServiceJob');
const Supplier = require('./models/Supplier');
const User = require('./models/User');

const app = express();
const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5175';
const shopModels = [Customer, Expense, Product, Purchase, Sale, ServiceJob, Supplier];

app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', shop: 'Chaurasia Electronics' });
});
app.use('/api', apiRoutes);

app.use((error, _req, res, _next) => {
  if (error.code === 11000) {
    return res.status(409).json({ message: 'That email, phone number, or SKU is already in use.' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'The requested record is not valid.' });
  }

  const status = error.status || 500;
  if (status >= 500) console.error('Shop API error:', error);
  return res.status(status).json({
    message: status < 500 ? error.message : 'Something went wrong. Please try again.',
  });
});

const start = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required in the backend environment.');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const firstUser = await User.findOne().sort({ createdAt: 1 });
  if (firstUser) {
    await Promise.all(shopModels.map((Model) =>
      Model.updateMany(
        { $or: [{ userId: { $exists: false } }, { userId: null }] },
        { $set: { userId: firstUser._id } }
      )
    ));
  }
  await Promise.all(shopModels.map((Model) => Model.syncIndexes()));
  const port = Number(process.env.PORT) || 3001;
  app.listen(port, () => console.log(`Chaurasia Electronics API listening on port ${port}`));
};

if (require.main === module) {
  start().catch((error) => {
    console.error('Failed to start Chaurasia Electronics API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
