
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log('\n------------------------------');
  console.log('INCOMING REQUEST');
  console.log('Method:', req.method);
  console.log('URL:', req.originalUrl);
  console.log('------------------------------');
  next();
});

// Connect to MongoDB
connectDB();

// Authentication routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Student management routes
const studentRoutes = require('./routes/studentRoutes');
app.use('/api/students', studentRoutes);

// Subject management routes
const subjectRoutes = require('./routes/subjectRoutes');
app.use('/api/subjects', subjectRoutes);

// Examination management routes
const examinationRoutes = require('./routes/examinationRoutes');
app.use('/api/examinations', examinationRoutes);

// Marks management routes
const markRoutes = require('./routes/markRoutes');
app.use('/api/marks', markRoutes);

// Attendance management routes
const attendanceRoutes = require('./routes/attendanceRoutes');
app.use('/api/attendance', attendanceRoutes);

// Timetable management routes
const timetableRoutes = require('./routes/timetableRoutes');
app.use('/api/timetable', timetableRoutes);

// Backend home route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'ExamTrack Backend is running successfully!'
  });
});

// API not found handler
app.use('/api/*path', (req, res) => {
  console.log('UNMATCHED API REQUEST:');
  console.log('Method:', req.method);
  console.log('URL:', req.originalUrl);

  res.status(404).json({
    message: 'API route not found',
    method: req.method,
    url: req.originalUrl
  });
});

// General not found handler
app.use((req, res) => {
  res.status(404).json({
    message: 'Route not found'
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('SERVER ERROR:', error);

  res.status(500).json({
    message: 'Internal server error'
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`ExamTrack server running on port ${PORT}`);
});
