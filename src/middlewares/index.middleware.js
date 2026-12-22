const mongoose = require('mongoose');

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const requireObjectId = (req, res, next) => {
    if (!/^[a-f\d]{24}$/i.test(req.params.id) || !mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'id must be a valid ObjectId' });
    }
    return next();
};

const requireJsonObject = (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ message: 'Request body must be a JSON object' });
    }
    return next();
};

const setCourse = (req, res, next) => {
    req.body = { ...req.body, course: req.params.id };
    next();
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.code === 11000) {
        return res.status(409).json({ message: 'A record with the same unique value already exists' });
    }
    if (err.status === 400 || err.name === 'ValidationError' || err.name === 'CastError') {
        return res.status(400).json({ message: err.message });
    }
    if (err.status === 404 || err.status === 409) {
        return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
};

module.exports = {
    asyncHandler,
    requireObjectId,
    requireJsonObject,
    setCourse,
    errorHandler
};