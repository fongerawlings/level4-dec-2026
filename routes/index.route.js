const { Router } = require('express');
const router = Router();

const indexController = require('../src/controllers/index.controller');
const indexMiddleware = require('../src/middlewares/index.middleware');

const {
  asyncHandler,
  requireObjectId,
  requireJsonObject,
  setCourse,
  errorHandler
} = indexMiddleware;

const resource = (path, controller) => {
  router.route(path)
    .get(asyncHandler(controller.getAll))
    .post(requireJsonObject, asyncHandler(controller.create));

  router.route(`${path}/:id`)
    .get(requireObjectId, asyncHandler(controller.getOne))
    .put(requireObjectId, requireJsonObject, asyncHandler(controller.update))
    .delete(requireObjectId, asyncHandler(controller.remove));
};

resource('/categories', indexController.categories);
resource('/instructors', indexController.instructors);
resource('/students', indexController.students);
resource('/classrooms', indexController.classrooms);
resource('/courses', indexController.courses);
resource('/schedules', indexController.schedules);
resource('/enrollments', indexController.enrollments);

router.route('/courses/:id/students')
  .get(requireObjectId, asyncHandler(indexController.getCourseStudents))
  .post(requireObjectId, requireJsonObject, asyncHandler(indexController.addStudent));

router.route('/courses/:id/schedules')
  .get(requireObjectId, asyncHandler(indexController.getCourseSchedules))
  .post(requireObjectId, requireJsonObject, setCourse, asyncHandler(indexController.schedules.create));

router.use(errorHandler);

module.exports = router;
