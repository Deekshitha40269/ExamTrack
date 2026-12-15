
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    role: {
      type: String,
      enum: ['admin', 'faculty', 'student'],
      required: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    mustChangePassword: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model('User', userSchema);

module.exports = User;
