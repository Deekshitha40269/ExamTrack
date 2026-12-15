
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Student = require('../models/Student');
const { protect } = require('../middleware/authMiddleware');

// All student routes require login
router.use(protect);

// Common error handler
const handleDatabaseError = (error, res) => {
  console.error('Student API Error:', error);

  // Duplicate Student ID or Email
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];

    return res.status(409).json({
      message:
        field === 'email'
          ? 'A student with this email already exists.'
          : 'This Student ID already exists.'
    });
  }

  // MongoDB validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: 'Something went wrong while processing the student.'
  });
};

// Validate MongoDB ID
const validateStudentId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid student record ID.'
    });
  }

  next();
};

// ADD STUDENT
router.post('/', async (req, res) => {
  try {
    console.log('ADD STUDENT ROUTE REACHED');

    const {
      studentId,
      fullName,
      email,
      department,
      year,
      semester,
      phone
    } = req.body;

    const student = await Student.create({
      studentId,
      fullName,
      email,
      department,
      year,
      semester,
      phone
    });

    return res.status(201).json({
      message: 'Student added successfully!',
      student
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// GET ALL STUDENTS
router.get('/', async (req, res) => {
  try {
    console.log('GET STUDENTS ROUTE REACHED');

    const students = await Student.find().sort({
      createdAt: -1
    });

    return res.status(200).json(students);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// SEARCH STUDENTS
router.get('/search', async (req, res) => {
  try {
    console.log('SEARCH STUDENTS ROUTE REACHED');

    const search = req.query.q || '';

    const students = await Student.find({
      $or: [
        {
          studentId: {
            $regex: search,
            $options: 'i'
          }
        },
        {
          fullName: {
            $regex: search,
            $options: 'i'
          }
        },
        {
          email: {
            $regex: search,
            $options: 'i'
          }
        },
        {
          department: {
            $regex: search,
            $options: 'i'
          }
        }
      ]
    }).sort({
      createdAt: -1
    });

    return res.status(200).json(students);

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// UPDATE STUDENT
router.put('/:id', validateStudentId, async (req, res) => {
  try {
    console.log('UPDATE STUDENT ROUTE REACHED:', req.params.id);

    const {
      fullName,
      email,
      department,
      year,
      semester,
      phone
    } = req.body;

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      {
        fullName,
        email,
        department,
        year,
        semester,
        phone
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!student) {
      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    return res.status(200).json({
      message: 'Student updated successfully!',
      student
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// DELETE STUDENT
router.delete('/:id', validateStudentId, async (req, res) => {
  try {
    console.log(
      'DELETE STUDENT ROUTE REACHED:',
      req.params.id
    );

    const student = await Student.findByIdAndDelete(
      req.params.id
    );

    if (!student) {
      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    console.log('STUDENT DELETED SUCCESSFULLY:', student.studentId);

    return res.status(200).json({
      message: 'Student deleted successfully!'
    });

  } catch (error) {
    return handleDatabaseError(error, res);
  }
});

// Export routes
module.exports = router;
