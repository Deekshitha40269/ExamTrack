const express = require('express');
const router = express.Router();

const {
  login,
  createUser,
  changePassword
} = require('../controllers/authController');

const { protect } = require('../middleware/authMiddleware');

// POST: Login - no authentication required
router.post('/login', login);

// POST: Create account - no authentication required
router.post('/create-user', (req, res, next) => {
  console.log('SIGNUP ROUTE REACHED');
  next();
}, createUser);

// PUT: Change password - login required
router.put('/change-password', protect, changePassword);

module.exports = router;
