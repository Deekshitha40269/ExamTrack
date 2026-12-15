
const express = require('express');
const router = express.Router();

const Subject = require('../models/Subject');

const {
  protect,
  authorize,
  requirePasswordChangeComplete
} = require('../middleware/authMiddleware');

// All subject routes require authentication
router.use(protect, requirePasswordChangeComplete);

// GET: View subjects
// Admin, Faculty and Students can view active subjects.
// Admin can also view inactive subjects.
router.get(
  '/',
  authorize('admin', 'faculty', 'student'),
  async (req, res) => {
    try {
      const filter =
        req.user.role === 'admin' ? {} : { isActive: true };

      const subjects = await Subject.find(filter).sort({
        subjectCode: 1
      });

      res.status(200).json(subjects);
    } catch (error) {
      res.status(500).json({
        message: 'Failed to retrieve subjects',
        error: error.message
      });
    }
  }
);

// POST: Add subject (Admin only)
router.post(
  '/',
  authorize('admin'),
  async (req, res) => {
    try {
      const {
        subjectCode,
        subjectName,
        department,
        semester,
        credits,
        description
      } = req.body;

      if (
        !subjectCode ||
        !subjectName ||
        !department ||
        semester === undefined ||
        credits === undefined
      ) {
        return res.status(400).json({
          message: 'Please provide all required subject details.'
        });
      }

      const subject = await Subject.create({
        subjectCode,
        subjectName,
        department,
        semester,
        credits,
        description
      });

      res.status(201).json({
        message: 'Subject added successfully!',
        subject
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: 'This subject code already exists.'
        });
      }

      res.status(400).json({
        message: 'Failed to add subject',
        error: error.message
      });
    }
  }
);

// PUT: Edit subject (Admin only)
router.put(
  '/:id',
  authorize('admin'),
  async (req, res) => {
    try {
      const allowedFields = [
        'subjectCode',
        'subjectName',
        'department',
        'semester',
        'credits',
        'description',
        'isActive'
      ];

      const updates = {};

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      }

      const subject = await Subject.findByIdAndUpdate(
        req.params.id,
        updates,
        {
          new: true,
          runValidators: true
        }
      );

      if (!subject) {
        return res.status(404).json({
          message: 'Subject not found.'
        });
      }

      res.status(200).json({
        message: 'Subject updated successfully!',
        subject
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: 'This subject code already exists.'
        });
      }

      res.status(400).json({
        message: 'Failed to update subject',
        error: error.message
      });
    }
  }
);

// DELETE: Deactivate subject (Admin only)
// Existing academic records are preserved.
router.delete(
  '/:id',
  authorize('admin'),
  async (req, res) => {
    try {
      const subject = await Subject.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      );

      if (!subject) {
        return res.status(404).json({
          message: 'Subject not found.'
        });
      }

      res.status(200).json({
        message: 'Subject deactivated successfully.'
      });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to deactivate subject',
        error: error.message
      });
    }
  }
);

module.exports = router;
