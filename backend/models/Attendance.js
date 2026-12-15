
const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true
    },

    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },

    // Identifies the exact period in the timetable
    timetableEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Timetable',
      required: true
    },

    studentName: {
      type: String,
      required: true,
      trim: true
    },

    rollNumber: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ['Present', 'Absent'],
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'attendance_register_entries'
  }
);

// One attendance entry per student, timetable period and date
attendanceSchema.index(
  {
    student: 1,
    timetableEntry: 1,
    date: 1
  },
  {
    unique: true
  }
);

const Attendance = mongoose.model(
  'Attendance',
  attendanceSchema
);

module.exports = Attendance;
