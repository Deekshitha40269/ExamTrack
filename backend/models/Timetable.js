
const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday'
      ]
    },

    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },

    subjectName: {
      type: String,
      required: true,
      trim: true
    },

    subjectCode: {
      type: String,
      required: true,
      trim: true
    },

    department: {
      type: String,
      required: true,
      trim: true
    },

    year: {
      type: Number,
      required: true,
      min: 1,
      max: 4
    },

    faculty: {
      type: String,
      required: true,
      trim: true
    },

    room: {
      type: String,
      required: true,
      trim: true
    },

    start: {
      type: String,
      required: true
    },

    end: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Allow multiple periods on the same day.
// Do not create a unique index on day or start time.

const Timetable = mongoose.model(
  'Timetable',
  timetableSchema
);

module.exports = Timetable;
