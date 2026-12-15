
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Examination = require('../models/Examination');
const { protect } = require('../middleware/authMiddleware');

// All examination routes require login
router.use(protect);

// Common error handler
const handleDatabaseError = (error, res) => {
  console.error('Examination API Error:', error);

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'An examination with this code already exists.'
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: 'Something went wrong while processing the examination.'
  });
};

// Validate MongoDB ID
const validateExamId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid examination ID.'
    });
  }

  next();
};

// ADD EXAMINATION
router.post('/', async (req, res) => {
  try {
    console.log('ADD EXAMINATION ROUTE REACHED');

    const {
      code,
      subject,
      department,
      semester,
      date,
      time,
      duration,
      maxMarks
    } = req.body;

    const examination = await Examination.create({
      code,
      subject,
      department,
      semester,
      date,
      time,
      duration,
      maxMarks
    });

    return res.status(201).json({
      message: 'Examination added successfully!',
      examination
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// GET ALL EXAMINATIONS
router.get('/', async (req, res) => {
  try {
    console.log('GET EXAMINATIONS ROUTE REACHED');

    const examinations = await Examination.find().sort({
      date: 1,
      time: 1
    });

    return res.status(200).json(examinations);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// SEARCH EXAMINATIONS
router.get('/search', async (req, res) => {
  try {
    const search = req.query.q || '';

    const examinations = await Examination.find({
      $or: [
        { code: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { semester: { $regex: search, $options: 'i' } }
      ]
    }).sort({
      date: 1,
      time: 1
    });

    return res.status(200).json(examinations);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// GET ONE EXAMINATION
router.get('/:id', validateExamId, async (req, res) => {
  try {
    const examination = await Examination.findById(req.params.id);

    if (!examination) {
      return res.status(404).json({
        message: 'Examination not found.'
      });
    }

    return res.status(200).json(examination);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// UPDATE EXAMINATION
router.put('/:id', validateExamId, async (req, res) => {
  try {
    console.log('UPDATE EXAMINATION ROUTE REACHED:', req.params.id);

    const {
      code,
      subject,
      department,
      semester,
      date,
      time,
      duration,
      maxMarks,
      status
    } = req.body;

    const examination = await Examination.findByIdAndUpdate(
      req.params.id,
      {
        code,
        subject,
        department,
        semester,
        date,
        time,
        duration,
        maxMarks,
        status
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!examination) {
      return res.status(404).json({
        message: 'Examination not found.'
      });
    }

    return res.status(200).json({
      message: 'Examination updated successfully!',
      examination
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// DELETE EXAMINATION
router.delete('/:id', validateExamId, async (req, res) => {
  try {
    console.log('DELETE EXAMINATION ROUTE REACHED:', req.params.id);

    const examination = await Examination.findByIdAndDelete(
      req.params.id
    );

    if (!examination) {
      return res.status(404).json({
        message: 'Examination not found.'
      });
    }

    return res.status(200).json({
      message: 'Examination deleted successfully!'
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

module.exports = router;
