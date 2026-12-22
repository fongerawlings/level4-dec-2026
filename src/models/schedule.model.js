const { Schema, model } = require('mongoose');

const scheduleSchema = new Schema({
  course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  classroom: { type: Schema.Types.ObjectId, ref: 'Classroom', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true }
}, { timestamps: true });

module.exports = model('Schedule', scheduleSchema);
