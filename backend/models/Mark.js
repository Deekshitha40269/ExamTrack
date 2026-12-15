
const mongoose = require('mongoose');

const markSchema = new mongoose.Schema(
  {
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
    subject: {
      type: String,
      required: true,
      trim: true
    },
    exam: {
      type: String,
      required: true,
      trim: true
    },
    maxMarks: {
      type: Number,
      required: true,
      min: 1
    },
    marksObtained: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { timestamps: true }
);

// Validate that obtained marks do not exceed maximum marks.
markSchema.pre('validate', function () {
  if (this.marksObtained > this.maxMarks) {
    this.invalidate(
      'marksObtained',
      'Marks obtained cannot exceed maximum marks.'
    );
  }
});

const Mark = mongoose.model('Mark', markSchema);

module.exports = Mark;
