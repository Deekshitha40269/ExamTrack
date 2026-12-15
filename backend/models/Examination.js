
const mongoose = require('mongoose');

const examinationSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    subject: {
      type: String,
      required: true,
      trim: true
    },

    department: {
      type: String,
      required: true,
      trim: true
    },

    semester: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: String,
      required: true
    },

    time: {
      type: String,
      required: true
    },

    duration: {
      type: Number,
      required: true,
      min: 1,
      max: 8
    },

    maxMarks: {
      type: Number,
      required: true,
      min: 1
    },

    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled'
    }
  },
  {
    timestamps: true
  }
);

const Examination = mongoose.model(
  'Examination',
  examinationSchema
);

module.exports = Examination;
