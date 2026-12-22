const { Schema, model } = require('mongoose');

const courseSchema = new Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  duration: { type: Number, required: true, min: 1 },
  capacity: { type: Number, default: 30, min: 1 },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  instructor: { type: Schema.Types.ObjectId, ref: 'Instructor' }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

courseSchema.virtual('enrollments', {
  ref: 'Enrollment',
  localField: '_id',
  foreignField: 'course'
});

module.exports = model('Course', courseSchema);
