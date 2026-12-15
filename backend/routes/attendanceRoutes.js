
const express = require('express');
const mongoose = require('mongoose');

const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);


// ==========================================
// GET COMPLETE ATTENDANCE HISTORY FOR STUDENT
// ==========================================

router.get('/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        message: 'Invalid student ID.'
      });
    }

    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    const records = await Attendance.find({
      student: studentId
    })
      .populate(
        'subject',
        'subjectCode subjectName department semester'
      )
      .populate(
        'timetableEntry',
        'day start end faculty room year department subjectName subjectCode'
      )
      .sort({
        date: 1,
        createdAt: 1
      });

    return res.status(200).json({
      student,
      totalPeriods: records.length,
      attendance: records,
      message: 'Student attendance history loaded successfully.'
    });

  } catch (error) {
    console.error('STUDENT ATTENDANCE HISTORY ERROR:', error);

    return res.status(500).json({
      message: 'Unable to load student attendance history.'
    });
  }
});


// ==========================================
// GET ATTENDANCE REGISTER
// ==========================================

router.get('/register', async (req, res) => {
  try {
    const { timetableEntryId, month } = req.query;

    if (!timetableEntryId || !month) {
      return res.status(400).json({
        message: 'Timetable period and month are required.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(timetableEntryId)) {
      return res.status(400).json({
        message: 'Invalid timetable period ID.'
      });
    }

    const timetableEntry = await Timetable.findById(
      timetableEntryId
    ).populate('subject');

    if (!timetableEntry) {
      return res.status(404).json({
        message: 'Timetable period not found.'
      });
    }

    const students = await Student.find().sort({
      studentId: 1
    });

    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    const attendanceRecords = await Attendance.find({
      timetableEntry: timetableEntryId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    });

    const attendanceMap = {};

    attendanceRecords.forEach((record) => {
      attendanceMap[record.student.toString()] = record.status;
    });

    const register = students.map((student) => ({
      _id: student._id,
      studentId: student.studentId,
      fullName: student.fullName,
      status: attendanceMap[student._id.toString()] || ''
    }));

    const lockedDates = [
      ...new Set(
        attendanceRecords.map((record) => record.date)
      )
    ];

    return res.status(200).json({
      timetableEntry,
      subject: timetableEntry.subject,
      month,
      students: register,
      lockedDates
    });

  } catch (error) {
    console.error('GET ATTENDANCE REGISTER ERROR:', error);

    return res.status(500).json({
      message: 'Unable to load attendance register.'
    });
  }
});


// ==========================================
// POST ATTENDANCE FOR A TIMETABLE PERIOD
// ==========================================

router.post('/post', async (req, res) => {
  try {
    const {
      timetableEntryId,
      date,
      records
    } = req.body;

    if (!timetableEntryId || !date || !Array.isArray(records)) {
      return res.status(400).json({
        message: 'Timetable period, date and attendance records are required.'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(timetableEntryId)) {
      return res.status(400).json({
        message: 'Invalid timetable period ID.'
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        message: 'Date must be in YYYY-MM-DD format.'
      });
    }

    const parsedDate = new Date(`${date}T00:00:00`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return res.status(400).json({
        message: 'Invalid attendance date.'
      });
    }

    // Sunday is a holiday
    if (parsedDate.getUTCDay() === 0) {
      return res.status(400).json({
        message: 'Attendance cannot be posted on Sunday.'
      });
    }

    const timetableEntry = await Timetable.findById(
      timetableEntryId
    ).populate('subject');

    if (!timetableEntry) {
      return res.status(404).json({
        message: 'Timetable period not found.'
      });
    }

    if (!records.length) {
      return res.status(400).json({
        message: 'No attendance records provided.'
      });
    }

    const studentIds = records.map((record) =>
      String(record.studentId || '')
    );

    if (studentIds.some(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    )) {
      return res.status(400).json({
        message: 'One or more student IDs are invalid.'
      });
    }

    // Prevent duplicate students in one submission
    if (new Set(studentIds).size !== studentIds.length) {
      return res.status(400).json({
        message: 'Duplicate students found in attendance records.'
      });
    }

    // Validate attendance statuses
    const invalidStatus = records.some(
      (record) =>
        !['Present', 'Absent'].includes(record.status)
    );

    if (invalidStatus) {
      return res.status(400).json({
        message: 'Attendance status must be Present or Absent.'
      });
    }

    const students = await Student.find({
      _id: {
        $in: studentIds
      }
    });

    if (students.length !== records.length) {
      return res.status(400).json({
        message: 'One or more students were not found.'
      });
    }

    // Check whether this exact timetable period and date
    // have already been posted
    const existingAttendance = await Attendance.findOne({
      timetableEntry: timetableEntryId,
      date
    });

    if (existingAttendance) {
      return res.status(409).json({
        message: 'Attendance has already been posted for this period and date. It is locked.'
      });
    }

    const studentMap = new Map(
      students.map((student) => [
        student._id.toString(),
        student
      ])
    );

    const attendanceDocuments = records.map((record) => {
      const student = studentMap.get(
        String(record.studentId)
      );

      return {
        student: student._id,
        subject: timetableEntry.subject._id,
        timetableEntry: timetableEntry._id,
        studentName: student.fullName,
        rollNumber: student.studentId,
        date,
        status: record.status
      };
    });

    const savedRecords = await Attendance.insertMany(
      attendanceDocuments
    );

    return res.status(201).json({
      message: 'Attendance posted and locked successfully.',
      totalRecords: savedRecords.length,
      attendance: savedRecords
    });

  } catch (error) {
    console.error('POST ATTENDANCE ERROR:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Attendance has already been posted for this period and date.'
      });
    }

    return res.status(500).json({
      message: 'Unable to post attendance.'
    });
  }
});


// ==========================================
// GET ACTIVE SUBJECTS
// ==========================================

router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find({
      isActive: true
    }).sort({
      subjectName: 1
    });

    return res.status(200).json(subjects);

  } catch (error) {
    console.error('GET ATTENDANCE SUBJECTS ERROR:', error);

    return res.status(500).json({
      message: 'Unable to load subjects.'
    });
  }
});


// ==========================================
// GET TIMETABLE PERIODS
// ==========================================

router.get('/periods', async (req, res) => {
  try {
    const { department, year } = req.query;

    const filter = {};

    if (department) {
      filter.department = department;
    }

    if (year) {
      filter.year = Number(year);
    }

    const periods = await Timetable.find(filter)
      .populate('subject')
      .sort({
        day: 1,
        start: 1
      });

    return res.status(200).json(periods);

  } catch (error) {
    console.error('GET TIMETABLE PERIODS ERROR:', error);

    return res.status(500).json({
      message: 'Unable to load timetable periods.'
    });
  }
});


module.exports = router;
