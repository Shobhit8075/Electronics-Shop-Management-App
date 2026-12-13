require('dotenv').config();
const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const apiRoutes = require('./routes/api');

const app = express();
const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:5175';

app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', shop: 'Chaurasia Electronics' });
});
app.use('/api', apiRoutes);

app.use((error, _req, res, _next) => {
  if (error.code === 11000) {
    if (error.keyPattern?.accountKey) {
      return res.status(409).json({ message: 'Shop admin is already set up. Please sign in.' });
    }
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
