
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const createAdmin = async () => {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
      throw new Error('MONGO_URI and JWT_SECRET must be configured.');
    }

    const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

    if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_NAME) {
      throw new Error('Set ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_NAME in .env.');
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error('Admin password must be at least 12 characters.');
    }

    await mongoose.connect(process.env.MONGO_URI);

    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      console.log('An Admin account already exists. No new Admin was created.');
      return;
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await User.create({
      username: ADMIN_USERNAME.trim().toUpperCase(),
      password: hashedPassword,
      fullName: ADMIN_NAME.trim(),
      role: 'admin',
      isActive: true,
      mustChangePassword: false
    });

    console.log('Initial Admin account created successfully!');
    console.log(`Admin username: ${ADMIN_USERNAME.trim().toUpperCase()}`);
  } catch (error) {
    console.error('Admin setup failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
