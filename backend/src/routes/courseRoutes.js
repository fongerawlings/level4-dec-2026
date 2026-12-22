const { Router } = require('express');
const mongoose = require('mongoose');
const courseController = require('../controllers/courseController');

const router = Router();

function validateCourseId(req, res, next) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id) || !mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Course id must be a valid ObjectId' });
  }
  return next();
}

function validateJsonObject(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }
  return next();
}

router.post('/', validateJsonObject, courseController.createCourse);
router.get('/', courseController.getCourses);
router.get('/:id', validateCourseId, courseController.getCourse);
router.put('/:id', validateCourseId, validateJsonObject, courseController.updateCourse);
router.delete('/:id', validateCourseId, courseController.deleteCourse);
router.post('/:id/students', validateCourseId, validateJsonObject, courseController.addStudent);

module.exports = router;
