require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const courseRoutes = require('./routes/courseRoutes');

const app = express();
const port = Number(process.env.PORT) || 3000;
const mongoUri = process.env.MONGODB_URI;

app.use(express.json());
app.use('/api/courses', courseRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === 'ValidationError' || error.name === 'CastError' || error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'A record with that email already exists' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
});

if (!mongoUri) {
  console.error('MONGODB_URI is required. Copy backend/.env.example to backend/.env and configure it.');
  process.exitCode = 1;
} else {
  mongoose.connect(mongoUri)
    .then(() => {
      app.listen(port, () => {
        console.log(`Course Management API listening on port ${port}`);
      });
    })
    .catch((error) => {
      console.error('Failed to connect to MongoDB:', error.message);
      process.exitCode = 1;
    });
}
