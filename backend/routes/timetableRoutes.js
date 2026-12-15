
const express = require('express');
const router = express.Router();

const mongoose = require('mongoose');
const Timetable = require('../models/Timetable');
const Subject = require('../models/Subject');
const { protect } = require('../middleware/authMiddleware');

console.log('TIMETABLE ROUTES LOADED SUCCESSFULLY');

router.use(protect);

// GET: Load all timetable entries
router.get('/', async (req, res) => {
  try {
    const timetable = await Timetable.find()
      .populate('subject')
      .sort({ day: 1, start: 1 });

    res.status(200).json(timetable);
  } catch (error) {
    console.error('GET TIMETABLE ERROR:', error.message);

    res.status(500).json({
      message: 'Unable to load timetable.'
    });
  }
});

// GET: Load active subjects
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find({
      isActive: true
    }).sort({ subjectName: 1 });

    res.status(200).json(subjects);
  } catch (error) {
    console.error('GET SUBJECTS ERROR:', error.message);

    res.status(500).json({
      message: 'Unable to load subjects.'
    });
  }
});

// POST: Add a timetable entry
router.post('/', async (req, res) => {
  try {
    const {
      day,
      subjectId,
      department,
      year,
      faculty,
      room,
      start,
      end
    } = req.body;

    // Check required fields
    if (
      !day ||
      !subjectId ||
      !department ||
      !year ||
      !faculty ||
      !room ||
      !start ||
      !end
    ) {
      return res.status(400).json({
        message: 'Please fill in all timetable fields.'
      });
    }

    // Validate day
    const validDays = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday'
    ];

    if (!validDays.includes(day)) {
      return res.status(400).json({
        message: 'Invalid timetable day.'
      });
    }

    // Validate academic year
    const academicYear = Number(year);

    if (
      !Number.isInteger(academicYear) ||
      academicYear < 1 ||
      academicYear > 4
    ) {
      return res.status(400).json({
        message: 'Academic year must be between 1 and 4.'
      });
    }

    // Validate time
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(start) || !timePattern.test(end)) {
      return res.status(400).json({
        message: 'Please enter valid start and end times.'
      });
    }

    if (end <= start) {
      return res.status(400).json({
        message: 'End time must be later than start time.'
      });
    }

    // Validate subject ID
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({
        message: 'Invalid subject selected.'
      });
    }

    // Find selected subject
    const subject = await Subject.findById(subjectId);

    if (!subject || !subject.isActive) {
      return res.status(404).json({
        message: 'Active subject not found.'
      });
    }

    if (
      subject.department.trim().toLowerCase() !==
      department.trim().toLowerCase()
    ) {
      return res.status(400).json({
        message: 'Selected subject does not belong to this department.'
      });
    }

    // Check overlapping classes for the same department and year
    const existingEntries = await Timetable.find({
      day,
      department,
      year: academicYear
    });

    const overlappingEntry = existingEntries.find(entry =>
      start < entry.end && end > entry.start
    );

    if (overlappingEntry) {
      return res.status(409).json({
        message: `This time overlaps with ${overlappingEntry.subjectName} (${overlappingEntry.start} - ${overlappingEntry.end}). Please choose another time.`
      });
    }

    // Save new timetable entry
    const newEntry = await Timetable.create({
      day,
      subject: subject._id,
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      department: subject.department,
      year: academicYear,
      faculty: faculty.trim(),
      room: room.trim(),
      start,
      end
    });

    const savedEntry = await Timetable.findById(newEntry._id)
      .populate('subject');

    res.status(201).json({
      message: 'Timetable entry added successfully.',
      timetable: savedEntry
    });

  } catch (error) {
    console.error('ADD TIMETABLE ERROR:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A duplicate timetable entry was detected. Please check your existing MongoDB indexes.'
      });
    }

    res.status(500).json({
      message: 'Unable to add timetable entry.',
      error: error.message
    });
  }
});

// DELETE: Remove timetable entry
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid timetable entry ID.'
      });
    }

    const entry = await Timetable.findByIdAndDelete(
      req.params.id
    );

    if (!entry) {
      return res.status(404).json({
        message: 'Timetable entry not found.'
      });
    }

    res.status(200).json({
      message: 'Timetable entry deleted successfully.'
    });

  } catch (error) {
    console.error('DELETE TIMETABLE ERROR:', error.message);

    res.status(500).json({
      message: 'Unable to delete timetable entry.'
    });
  }
});

module.exports = router;
