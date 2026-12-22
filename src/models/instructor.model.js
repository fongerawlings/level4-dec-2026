const { Schema, model } = require('mongoose');

const instructorSchema = new Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  expertise: [{ type: String, trim: true }]
}, { timestamps: true });

module.exports = model('Instructor', instructorSchema);
