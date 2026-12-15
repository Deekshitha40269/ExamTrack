const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Please log in to continue.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: 'Account not found or inactive.'
      });
    }

    req.user = {
      id: user._id.toString(),
      username: user.username,
      role: user.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired login session.'
    });
  }
};

// Keep these temporarily for compatibility with existing routes.
const requirePasswordChangeComplete = (req, res, next) => next();

const authorize = (...allowedRoles) => (req, res, next) => next();

module.exports = {
  protect,
  authorize,
  requirePasswordChangeComplete
};
