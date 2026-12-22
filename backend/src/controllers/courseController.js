const mongoose = require('mongoose');
const Course = require('../models/Course');
const Student = require('../models/Student');

const courseFields = [
  'title',
  'description',
  'category',
  'durationHours',
  'schedule',
  'classroom'
];

function pickCourseFields(body) {
  return courseFields.reduce((fields, key) => {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      fields[key] = body[key];
    }
    return fields;
  }, {});
}

function hasCourseId(student, courseId) {
  return student.courses.some((id) => id.equals(courseId));
}

function hasStudentId(course, studentId) {
  return course.students.some((id) => id.equals(studentId));
}

exports.createCourse = async (req, res, next) => {
  try {
    const course = await Course.create(pickCourseFields(req.body));
    res.status(201).json({ course });
  } catch (error) {
    next(error);
  }
};

exports.getCourses = async (req, res, next) => {
  try {
    const courses = await Course.find().populate('students');
    res.status(200).json({ courses });
  } catch (error) {
    next(error);
  }
};

exports.getCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).populate('students');
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    return res.status(200).json({ course });
  } catch (error) {
    return next(error);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const updates = pickCourseFields(req.body);
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Provide at least one course field to update' });
    }

    const course = await Course.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    return res.status(200).json({ course });
  } catch (error) {
    return next(error);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    await Student.updateMany(
      { courses: course._id },
      { $pull: { courses: course._id } }
    );
    return res.status(200).json({ message: 'Course deleted' });
  } catch (error) {
    return next(error);
  }
};

exports.addStudent = async (req, res, next) => {
  try {
    const { studentId, email, firstName, lastName, phone } = req.body;
    if (Boolean(studentId) === Boolean(email)) {
      return res.status(400).json({ error: 'Provide either studentId or email' });
    }
    if (studentId && (typeof studentId !== 'string'
      || !/^[a-f\d]{24}$/i.test(studentId)
      || !mongoose.isValidObjectId(studentId))) {
      return res.status(400).json({ error: 'studentId must be a valid ObjectId' });
    }
    if (email && (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
      return res.status(400).json({ error: 'A valid email is required' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    let student;
    if (studentId) {
      student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({ error: 'Student not found' });
      }
    } else {
      const normalizedEmail = email.trim().toLowerCase();
      const existingStudent = await Student.findOne({ email: normalizedEmail });
      if (!existingStudent && (!firstName || !lastName)) {
        return res.status(400).json({
          error: 'firstName and lastName are required when creating a student'
        });
      }

      student = await Student.findOneAndUpdate(
        { email: normalizedEmail },
        {
          $setOnInsert: {
            email: normalizedEmail,
            firstName,
            lastName,
            phone
          }
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
    }

    const alreadyEnrolled = hasStudentId(course, student._id) && hasCourseId(student, course._id);
    await Promise.all([
      Course.updateOne({ _id: course._id }, { $addToSet: { students: student._id } }),
      Student.updateOne({ _id: student._id }, { $addToSet: { courses: course._id } })
    ]);

    const populatedCourse = await Course.findById(course._id).populate('students');
    return res.status(alreadyEnrolled ? 200 : 201).json({
      course: populatedCourse,
      student
    });
  } catch (error) {
    return next(error);
  }
};
