require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const indexRoute = require('./routes/index.route');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));
app.use('/api', indexRoute);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.status === 400 || error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'A record with the same unique value already exists' });
  }

  console.error(error);
  return res.status(error.status || 500).json({
    message: error.status ? error.message : 'Internal server error'
  });
});

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required. Copy .env.example to .env and configure it.');
  }

  await mongoose.connect(mongoUri);
  app.listen(port, () => {
    console.log(`Course Management API listening on port ${port}`);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Failed to start the Course Management API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
