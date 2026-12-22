const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    category: {
      type: String,
      trim: true
    },
    durationHours: {
      type: Number,
      min: 1
    },
    schedule: {
      type: String,
      trim: true
    },
    classroom: {
      type: String,
      trim: true
    },
    students: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);
