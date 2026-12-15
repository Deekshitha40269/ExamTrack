
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Mark = require('../models/Mark');
const { protect } = require('../middleware/authMiddleware');

// Require login for all marks routes
router.use(protect);

// Handle database errors
const handleDatabaseError = (error, res) => {
  console.error('Marks API Error:', error);

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'Duplicate marks record.'
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: 'Something went wrong while processing marks.'
  });
};

// Validate MongoDB ID
const validateMarkId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid marks record ID.'
    });
  }

  next();
};

// ADD MARKS
router.post('/', async (req, res) => {
  try {
    console.log('ADD MARKS ROUTE REACHED');

    const {
      studentName,
      rollNumber,
      subject,
      exam,
      maxMarks,
      marksObtained
    } = req.body;

    if (Number(marksObtained) > Number(maxMarks)) {
      return res.status(400).json({
        message: 'Marks obtained cannot exceed maximum marks.'
      });
    }

    const mark = await Mark.create({
      studentName,
      rollNumber,
      subject,
      exam,
      maxMarks,
      marksObtained
    });

    return res.status(201).json({
      message: 'Marks saved successfully!',
      mark
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// GET ALL MARKS
router.get('/', async (req, res) => {
  try {
    console.log('GET MARKS ROUTE REACHED');

    const marks = await Mark.find().sort({
      createdAt: -1
    });

    return res.status(200).json(marks);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// SEARCH MARKS
router.get('/search', async (req, res) => {
  try {
    const search = req.query.q || '';

    const marks = await Mark.find({
      $or: [
        { studentName: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { exam: { $regex: search, $options: 'i' } }
      ]
    }).sort({
      createdAt: -1
    });

    return res.status(200).json(marks);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// GET ONE MARKS RECORD
router.get('/:id', validateMarkId, async (req, res) => {
  try {
    const mark = await Mark.findById(req.params.id);

    if (!mark) {
      return res.status(404).json({
        message: 'Marks record not found.'
      });
    }

    return res.status(200).json(mark);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// UPDATE MARKS
router.put('/:id', validateMarkId, async (req, res) => {
  try {
    console.log('UPDATE MARKS ROUTE REACHED:', req.params.id);

    const {
      studentName,
      rollNumber,
      subject,
      exam,
      maxMarks,
      marksObtained
    } = req.body;

    if (Number(marksObtained) > Number(maxMarks)) {
      return res.status(400).json({
        message: 'Marks obtained cannot exceed maximum marks.'
      });
    }

    const mark = await Mark.findByIdAndUpdate(
      req.params.id,
      {
        studentName,
        rollNumber,
        subject,
        exam,
        maxMarks,
        marksObtained
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!mark) {
      return res.status(404).json({
        message: 'Marks record not found.'
      });
    }

    return res.status(200).json({
      message: 'Marks updated successfully!',
      mark
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// DELETE MARKS
router.delete('/:id', validateMarkId, async (req, res) => {
  try {
    console.log('DELETE MARKS ROUTE REACHED:', req.params.id);

    const mark = await Mark.findByIdAndDelete(req.params.id);

    if (!mark) {
      return res.status(404).json({
        message: 'Marks record not found.'
      });
    }

    return res.status(200).json({
      message: 'Marks deleted successfully!'
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

module.exports = router;
