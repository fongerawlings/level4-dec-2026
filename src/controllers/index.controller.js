const mongoose = require('mongoose');
const Category = require('../models/category.model');
const Instructor = require('../models/instructor.model');
const Student = require('../models/student.model');
const Course = require('../models/course.model');
const Classroom = require('../models/classroom.model');
const Schedule = require('../models/schedule.model');
const Enrollment = require('../models/enrollment.model');

const fail = (status, message) => Object.assign(new Error(message), { status });

const isObjectId = (id) => typeof id === 'string'
  && /^[a-f\d]{24}$/i.test(id)
  && mongoose.isValidObjectId(id);

const findOr404 = async (Model, id) => {
  if (!isObjectId(String(id))) {
    throw fail(400, `${Model.modelName} id must be a valid ObjectId`);
  }
  const doc = await Model.findById(id);
  if (!doc) {
    throw fail(404, `${Model.modelName} not found`);
  }
  return doc;
};

const allowedFields = (Model) => Object.keys(Model.schema.paths)
  .filter((field) => !['_id', '__v', 'createdAt', 'updatedAt'].includes(field));

const pickFields = (Model, body) => allowedFields(Model).reduce((fields, key) => {
  if (Object.prototype.hasOwnProperty.call(body, key)) {
    fields[key] = body[key];
  }
  return fields;
}, {});

const crud = (Model, {
  refs = {},
  populate = [],
  check,
  usedBy = [],
  cascade = []
} = {}) => {
  const save = async (doc, body) => {
    for (const [field, Ref] of Object.entries(refs)) {
      if (!Object.prototype.hasOwnProperty.call(body, field) || body[field] == null) {
        continue;
      }
      await findOr404(Ref, body[field]);
    }

    await doc.validate();
    if (check) {
      await check(doc);
    }
    await doc.save();
    return doc.populate(populate);
  };

  return {
    create: async (req, res) => {
      const body = pickFields(Model, req.body);
      res.status(201).json(await save(new Model(body), body));
    },
    getAll: async (req, res) => {
      res.status(200).json(await Model.find().populate(populate));
    },
    getOne: async (req, res) => {
      const doc = await findOr404(Model, req.params.id);
      res.status(200).json(await doc.populate(populate));
    },
    update: async (req, res) => {
      const body = pickFields(Model, req.body);
      if (Object.keys(body).length === 0) {
        throw fail(400, 'Provide at least one valid field to update');
      }
      const doc = await findOr404(Model, req.params.id);
      doc.set(body);
      res.status(200).json(await save(doc, body));
    },
    remove: async (req, res) => {
      const doc = await findOr404(Model, req.params.id);
      for (const [Other, field] of usedBy) {
        if (await Other.exists({ [field]: doc._id })) {
          throw fail(409, `${Model.modelName} is still used by a ${Other.modelName}`);
        }
      }
      for (const [Other, field] of cascade) {
        await Other.deleteMany({ [field]: doc._id });
      }
      await doc.deleteOne();
      res.status(200).json({ message: `${Model.modelName} deleted` });
    }
  };
};

const checkSchedule = async (schedule) => {
  if (schedule.startTime >= schedule.endTime) {
    throw fail(400, 'endTime must be after startTime');
  }

  const clash = await Schedule.exists({
    _id: { $ne: schedule._id },
    classroom: schedule.classroom,
    startTime: { $lt: schedule.endTime },
    endTime: { $gt: schedule.startTime }
  });
  if (clash) {
    throw fail(409, 'Classroom is already booked for this time');
  }
};

const addStudent = async (req, res) => {
  const { studentId, email, firstName, lastName, phone } = req.body;
  const hasStudentId = Object.prototype.hasOwnProperty.call(req.body, 'studentId');
  const hasEmail = Object.prototype.hasOwnProperty.call(req.body, 'email');
  if (hasStudentId === hasEmail) {
    throw fail(400, 'Provide either studentId or email');
  }
  if (hasStudentId && !isObjectId(studentId)) {
    throw fail(400, 'studentId must be a valid ObjectId');
  }
  if (hasEmail && (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
    throw fail(400, 'A valid email is required');
  }

  const course = await findOr404(Course, req.params.id);
  let student = hasStudentId
    ? await findOr404(Student, studentId)
    : await Student.findOne({ email: email.trim().toLowerCase() });

  if (!student && (!firstName || !lastName)) {
    throw fail(400, 'firstName and lastName are required when creating a student');
  }

  if (student) {
    const existing = await Enrollment.findOne({ course: course._id, student: student._id });
    if (existing) {
      return res.status(200).json(await existing.populate('student'));
    }
  }

  const activeEnrollments = await Enrollment.countDocuments({
    course: course._id,
    status: 'active'
  });
  if (activeEnrollments >= course.capacity) {
    throw fail(409, 'Course is full');
  }

  if (!student) {
    student = await Student.findOneAndUpdate(
      { email: email.trim().toLowerCase() },
      {
        $setOnInsert: {
          email: email.trim().toLowerCase(),
          firstName,
          lastName,
          phone
        }
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const enrollment = await Enrollment.create({
    course: course._id,
    student: student._id
  });
  res.status(201).json(await enrollment.populate('student'));
};

const getCourseStudents = async (req, res) => {
  const course = await findOr404(Course, req.params.id);
  const enrollments = await Enrollment.find({ course: course._id }).populate('student');
  res.status(200).json(enrollments);
};

const getCourseSchedules = async (req, res) => {
  const course = await findOr404(Course, req.params.id);
  const schedules = await Schedule.find({ course: course._id })
    .populate('classroom')
    .sort('startTime');
  res.status(200).json(schedules);
};

module.exports = {
  categories: crud(Category, { usedBy: [[Course, 'category']] }),
  instructors: crud(Instructor, { usedBy: [[Course, 'instructor']] }),
  students: crud(Student, { cascade: [[Enrollment, 'student']] }),
  classrooms: crud(Classroom, { usedBy: [[Schedule, 'classroom']] }),
  courses: crud(Course, {
    refs: { category: Category, instructor: Instructor },
    populate: [
      'category',
      'instructor',
      { path: 'enrollments', populate: { path: 'student' } }
    ],
    cascade: [[Schedule, 'course'], [Enrollment, 'course']]
  }),
  schedules: crud(Schedule, {
    refs: { course: Course, classroom: Classroom },
    populate: ['course', 'classroom'],
    check: checkSchedule
  }),
  enrollments: crud(Enrollment, {
    refs: { student: Student, course: Course },
    populate: ['student', 'course']
  }),
  addStudent,
  getCourseStudents,
  getCourseSchedules
};