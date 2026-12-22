const { Schema, model } = require('mongoose');

const classroomSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  capacity: { type: Number, required: true, min: 1 },
  location: { type: String, trim: true }
}, { timestamps: true });

module.exports = model('Classroom', classroomSchema);
