
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Generate login token
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
};

// ==========================================
// LOGIN - Only registered users can log in
// ==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.'
      });
    }

    // Find registered account in MongoDB
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select('+password');

    // Reject unregistered or inactive accounts
    if (!user || !user.isActive) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    // Verify password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    // Generate authentication token
    const token = generateToken(user);

    return res.status(200).json({
      message: 'Login successful!',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      message: 'Login failed. Please try again.'
    });
  }
};

// ==========================================
// SIGNUP - Create a new account
// ==========================================
exports.createUser = async (req, res) => {
  console.log('SIGNUP REQUEST REACHED AUTH CONTROLLER');

  try {
    const { username, password, fullName, email } = req.body;

    if (!username || !password || !fullName || !email) {
      return res.status(400).json({
        message: 'Please provide all required details.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toUpperCase();

    // Check whether email already exists
    const existingEmail = await User.findOne({
      email: normalizedEmail
    });

    // Check whether username already exists
    const existingUsername = await User.findOne({
      username: normalizedUsername
    });

    console.log('Signup duplicate check:', {
      emailExists: !!existingEmail,
      usernameExists: !!existingUsername
    });

    if (existingEmail || existingUsername) {
      return res.status(409).json({
        message: existingEmail
          ? 'This email is already registered.'
          : 'This username is already taken.'
      });
    }

    // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create ordinary user account
    const newUser = await User.create({
      username: normalizedUsername,
      password: hashedPassword,
      fullName: fullName.trim(),
      email: normalizedEmail,
      role: 'student',
      mustChangePassword: false
    });

    console.log('New account created successfully');

    return res.status(201).json({
      message: 'Account created successfully!',
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error('Signup error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This email or username is already registered.'
      });
    }

    return res.status(500).json({
      message: 'Account creation failed.'
    });
  }
};

// ==========================================
// CHANGE PASSWORD - Logged-in users
// ==========================================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Both passwords are required.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'New password must contain at least 8 characters.'
      });
    }

    const user = await User.findById(req.user.id)
      .select('+password');

    if (!user || !user.isActive) {
      return res.status(404).json({
        message: 'User account not found.'
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: 'Current password is incorrect.'
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;

    await user.save();

    return res.status(200).json({
      message: 'Password changed successfully!'
    });

  } catch (error) {
    console.error('Password change error:', error);

    return res.status(500).json({
      message: 'Password change failed.'
    });
  }
};
