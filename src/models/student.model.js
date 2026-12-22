const { Schema, model } = require('mongoose');

const studentSchema = new Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  dateOfBirth: Date
}, { timestamps: true });

module.exports = model('Student', studentSchema);
