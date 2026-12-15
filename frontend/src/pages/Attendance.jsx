
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarCheck,
  Search,
  CheckCircle2,
  XCircle,
  Users,
  TrendingUp,
  Save,
  Lock,
  Clock,
  ChevronLeft,
  ChevronRight,
  Printer
} from 'lucide-react';

import NavigationMenu from './NavigationMenu';
import './Attendance.css';

const API_URL = 'https://examtrack-backend.onrender.com/api';

const departments = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Electrical',
  'Mechanical',
  'Civil',
  'AIDS'
];

const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

function Attendance({ onNavigate, onLogout, token }) {
  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('1');
  const [periods, setPeriods] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');

  const [selectedDate, setSelectedDate] = useState(todayString);
  const [attendance, setAttendance] = useState([]);
  const [lockedDates, setLockedDates] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const getHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  });

  const selectedPeriodData = periods.find(
    (period) => period._id === selectedPeriod
  );

  const selectedMonth = selectedDate.slice(0, 7);

  const dateObject = new Date(`${selectedDate}T00:00:00`);
  const selectedWeekday = weekdays[dateObject.getDay()];

  const isSunday = dateObject.getDay() === 0;

  const isLocked = lockedDates.includes(selectedDate);

  // Load timetable periods for the selected department and year
  const loadPeriods = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setMessage('');

      if (!token) {
        throw new Error('Login token is missing. Please log in again.');
      }

      if (!department || !year) {
        setPeriods([]);
        setSelectedPeriod('');
        setAttendance([]);
        setLoading(false);
        return;
      }

      const response = await fetch(
        `${API_URL}/attendance/periods?department=${encodeURIComponent(department)}&year=${year}`,
        {
          headers: getHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load timetable periods.');
      }

      const loadedPeriods = Array.isArray(data) ? data : [];

      setPeriods(loadedPeriods);

      // Keep the selected period if it still exists
      setSelectedPeriod((previous) =>
        loadedPeriods.some((period) => period._id === previous)
          ? previous
          : ''
      );

      setAttendance([]);
      setLockedDates([]);

    } catch (err) {
      console.error('Period loading error:', err);
      setError(err.message || 'Unable to load timetable periods.');
      setPeriods([]);
      setSelectedPeriod('');
    } finally {
      setLoading(false);
    }
  }, [department, year, token]);

  useEffect(() => {
    loadPeriods();
  }, [loadPeriods]);

  // Only show periods scheduled on the selected weekday
  const availablePeriods = useMemo(() => {
    return periods.filter(
      (period) => period.day === selectedWeekday
    );
  }, [periods, selectedWeekday]);

  // Clear a period selection if it is not scheduled on the selected day
  useEffect(() => {
    if (
      selectedPeriod &&
      !availablePeriods.some(
        (period) => period._id === selectedPeriod
      )
    ) {
      setSelectedPeriod('');
      setAttendance([]);
      setLockedDates([]);
    }
  }, [selectedDate, selectedPeriod, availablePeriods]);

  // Load monthly register for the selected timetable period
  const loadRegister = useCallback(async () => {
    if (!selectedPeriod || !selectedDate || !token) {
      setAttendance([]);
      setLockedDates([]);
      return;
    }

    try {
      setLoading(true);
      setError('');
      setMessage('');

      const query = new URLSearchParams({
        timetableEntryId: selectedPeriod,
        month: selectedMonth
      });

      const response = await fetch(
        `${API_URL}/attendance/register?${query.toString()}`,
        {
          headers: getHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load attendance register.');
      }

      setLockedDates(data.lockedDates || []);

      const savedRecords = new Map();

      (data.students || []).forEach((student) => {
        (student.attendance || []).forEach((record) => {
          savedRecords.set(
            `${student.studentId}_${record.date}`,
            record.status
          );
        });
      });

      const updatedAttendance = (data.students || [])
        .map((student) => ({
          _id: student.studentId,
          name: student.studentName,
          roll: student.rollNumber,
          status:
            savedRecords.get(`${student.studentId}_${selectedDate}`) ||
            'Not Marked'
        }))
        .sort((a, b) =>
          String(a.roll).localeCompare(
            String(b.roll),
            undefined,
            { numeric: true }
          )
        );

      setAttendance(updatedAttendance);

    } catch (err) {
      console.error('Register loading error:', err);
      setError(err.message || 'Unable to load attendance.');
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, selectedDate, selectedMonth, token]);

  useEffect(() => {
    loadRegister();
  }, [loadRegister]);

  // Change attendance status
  const updateStatus = (studentId, status) => {
    if (isLocked || isSunday) return;

    setAttendance((previous) =>
      previous.map((student) =>
        student._id === studentId
          ? { ...student, status }
          : student
      )
    );

    setMessage('');
    setError('');
  };

  // Statistics
  const presentCount = attendance.filter(
    (student) => student.status === 'Present'
  ).length;

  const absentCount = attendance.filter(
    (student) => student.status === 'Absent'
  ).length;

  const totalStudents = attendance.length;
  const markedCount = presentCount + absentCount;
  const unmarkedCount = totalStudents - markedCount;

  const percentage = markedCount
    ? Math.round((presentCount / markedCount) * 100)
    : 0;

  // Search
  const filteredAttendance = attendance.filter((student) => {
    const search = searchTerm.toLowerCase();

    return (
      student.name?.toLowerCase().includes(search) ||
      student.roll?.toLowerCase().includes(search)
    );
  });

  // Post attendance for the selected timetable period
  const saveAttendance = async () => {
    try {
      setSaving(true);
      setMessage('');
      setError('');

      if (!selectedPeriod) {
        throw new Error('Please select a timetable period first.');
      }

      if (isSunday) {
        throw new Error('Sunday is a holiday.');
      }

      if (isLocked) {
        throw new Error('This attendance register is already locked.');
      }

      if (attendance.some(
        (student) => !['Present', 'Absent'].includes(student.status)
      )) {
        throw new Error('Please mark every student Present or Absent.');
      }

      if (attendance.length === 0) {
        throw new Error('No students are available in this register.');
      }

      const records = attendance.map((student) => ({
        studentId: student._id,
        status: student.status
      }));

      const response = await fetch(
        `${API_URL}/attendance/post`,
        {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({
            timetableEntryId: selectedPeriod,
            date: selectedDate,
            records
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to post attendance.');
      }

      setMessage(
        'Attendance posted successfully. This period is now locked.'
      );

      await loadRegister();

    } catch (err) {
      console.error('Attendance posting error:', err);
      setError(err.message || 'Unable to post attendance.');
    } finally {
      setSaving(false);
    }
  };

  // Change month while keeping the selected day where possible
  const changeMonth = (direction) => {
    const current = new Date(`${selectedDate}T00:00:00`);
    const day = current.getDate();

    const target = new Date(
      current.getFullYear(),
      current.getMonth() + direction,
      1
    );

    const lastDay = new Date(
      target.getFullYear(),
      target.getMonth() + 1,
      0
    ).getDate();

    target.setDate(Math.min(day, lastDay));

    const formatted = [
      target.getFullYear(),
      String(target.getMonth() + 1).padStart(2, '0'),
      String(target.getDate()).padStart(2, '0')
    ].join('-');

    setSelectedDate(formatted);
  };

  // Monthly calendar
  const calendarDays = useMemo(() => {
    const [yearValue, monthValue] = selectedMonth.split('-').map(Number);

    const firstDay = new Date(yearValue, monthValue - 1, 1).getDay();

    const numberOfDays = new Date(
      yearValue,
      monthValue,
      0
    ).getDate();

    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: numberOfDays }, (_, index) => index + 1)
    ];
  }, [selectedMonth]);

  const formatDate = (day) =>
    `${selectedMonth}-${String(day).padStart(2, '0')}`;

  const selectCalendarDate = (day) => {
    if (!day) return;
    setSelectedDate(formatDate(day));
  };

  const formatMonth = () =>
    new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString(
      'en-IN',
      { month: 'long', year: 'numeric' }
    );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="attendance-page">

      <NavigationMenu
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="attendance-header">
        <div className="attendance-heading-left">
          <div>
            <div className="attendance-eyebrow">
              EXAMTRACK MANAGEMENT
            </div>

            <h1>
              <CalendarCheck size={27} />
              Attendance Management
            </h1>

            <p className="attendance-subtitle">
              Manage subject-wise attendance for every timetable period.
            </p>
          </div>
        </div>

        <div className="attendance-date">
          <label htmlFor="attendance-date">Select Date</label>

          <input
            id="attendance-date"
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      </div>

      {/* Department and year selection */}
      <div className="attendance-content attendance-selection">

        <div className="attendance-filter">
          <label htmlFor="attendance-department">Department</label>

          <select
            id="attendance-department"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="">Select Department</option>

            {departments.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

        <div className="attendance-filter">
          <label htmlFor="attendance-year">Academic Year</label>

          <select
            id="attendance-year"
            value={year}
            onChange={(event) => setYear(event.target.value)}
          >
            <option value="1">First Year</option>
            <option value="2">Second Year</option>
            <option value="3">Third Year</option>
            <option value="4">Fourth Year</option>
          </select>
        </div>

        <div className="attendance-filter">
          <label>Selected Weekday</label>
          <div className="attendance-day-display">
            {selectedWeekday}
          </div>
        </div>

      </div>

      {/* Timetable period selection */}
      <div className="attendance-content attendance-period-section">

        <div className="attendance-table-header">
          <div>
            <h2>Scheduled Periods</h2>
            <p>Select the exact period for which you want to record attendance.</p>
          </div>
          <Clock size={23} />
        </div>

        {!department ? (
          <p className="attendance-empty">
            Select a department to view its timetable periods.
          </p>
        ) : loading && periods.length === 0 ? (
          <p className="attendance-empty">Loading timetable periods...</p>
        ) : availablePeriods.length === 0 ? (
          <p className="attendance-empty">
            No timetable periods are scheduled for {selectedWeekday}.
          </p>
        ) : (
          <div className="attendance-period-list">
            {availablePeriods.map((period) => (
              <button
                type="button"
                key={period._id}
                className={`attendance-period-card ${
                  selectedPeriod === period._id ? 'active' : ''
                }`}
                onClick={() => {
                  setSelectedPeriod(period._id);
                  setMessage('');
                  setError('');
                }}
              >
                <strong>{period.subjectName}</strong>
                <span>{period.subjectCode}</span>
                <span>{period.start} – {period.end}</span>
                <span>{period.room}</span>
              </button>
            ))}
          </div>
        )}

      </div>

      {/* Monthly calendar */}
      {selectedPeriod && (
        <div className="attendance-content attendance-calendar-section">

          <div className="attendance-calendar-header">
            <div>
              <h2>Monthly Attendance Register</h2>
              <p>
                {selectedPeriodData?.subjectName} · {selectedWeekday}
              </p>
            </div>

            <div className="attendance-month-controls">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={20} />
              </button>

              <strong>{formatMonth()}</strong>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="attendance-calendar-grid">
            {weekdays.map((day) => (
              <div key={day} className="attendance-calendar-weekday">
                {day.slice(0, 3)}
              </div>
            ))}

            {calendarDays.map((day, index) => {
              const date = day ? formatDate(day) : '';
              const isSelected = date === selectedDate;
              const isPosted = lockedDates.includes(date);
              const sunday = day
                ? new Date(`${date}T00:00:00`).getDay() === 0
                : false;

              return (
                <button
                  type="button"
                  key={`${selectedMonth}-${index}`}
                  className={`attendance-calendar-day ${
                    !day ? 'empty' : ''
                  } ${isSelected ? 'selected' : ''} ${
                    isPosted ? 'posted' : ''
                  } ${sunday ? 'holiday' : ''}`}
                  disabled={!day}
                  onClick={() => selectCalendarDate(day)}
                >
                  {day && (
                    <>
                      <span>{day}</span>
                      {isPosted && <Lock size={12} />}
                      {sunday && <small>Holiday</small>}
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="attendance-calendar-legend">
            <span><i className="legend-selected"></i> Selected date</span>
            <span><i className="legend-posted"></i> Posted / Locked</span>
            <span><i className="legend-holiday"></i> Sunday holiday</span>
          </div>

        </div>
      )}

      {/* Attendance statistics */}
      {selectedPeriod && (
        <div className="attendance-stats">

          <div className="attendance-stat-card">
            <div className="attendance-stat-icon purple">
              <Users size={22} />
            </div>
            <div>
              <h3>{totalStudents}</h3>
              <p>Total Students</p>
            </div>
          </div>

          <div className="attendance-stat-card">
            <div className="attendance-stat-icon green">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <h3>{presentCount}</h3>
              <p>Present</p>
            </div>
          </div>

          <div className="attendance-stat-card">
            <div className="attendance-stat-icon red">
              <XCircle size={22} />
            </div>
            <div>
              <h3>{absentCount}</h3>
              <p>Absent</p>
            </div>
          </div>

          <div className="attendance-stat-card">
            <div className="attendance-stat-icon blue">
              <TrendingUp size={22} />
            </div>
            <div>
              <h3>{percentage}%</h3>
              <p>Attendance Rate</p>
            </div>
          </div>

        </div>
      )}

      {/* Student attendance register */}
      {selectedPeriod && (
        <div className="attendance-content">

          <div className="attendance-table-header">
            <div>
              <h2>Student Attendance</h2>
              <p>
                {selectedPeriodData?.subjectName} · {selectedDate}
                {' · '}
                {markedCount} of {totalStudents} students marked
                {unmarkedCount > 0 ? ` · ${unmarkedCount} not marked` : ''}
              </p>
            </div>

            <div className="attendance-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search name or roll number..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>

          {isSunday && (
            <p className="attendance-message attendance-error">
              Sunday is a holiday. Attendance cannot be posted.
            </p>
          )}

          {isLocked && (
            <p className="attendance-message attendance-locked-message">
              <Lock size={17} />
              This period's attendance has already been posted and is locked.
            </p>
          )}

          {error && (
            <p className="attendance-message attendance-error">{error}</p>
          )}

          <div className="attendance-table-wrapper">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Attendance Status</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="3" className="attendance-empty">
                      Loading attendance register...
                    </td>
                  </tr>
                ) : filteredAttendance.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="attendance-empty">
                      {attendance.length === 0
                        ? 'No students found. Add students in Student Management first.'
                        : 'No matching students found.'}
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <span className="marks-roll">{student.roll}</span>
                      </td>

                      <td><strong>{student.name}</strong></td>

                      <td>
                        <div className="attendance-status-buttons">
                          <button
                            type="button"
                            className={`attendance-present ${
                              student.status === 'Present' ? 'active' : ''
                            }`}
                            disabled={isLocked || isSunday}
                            onClick={() => updateStatus(student._id, 'Present')}
                          >
                            <CheckCircle2 size={16} />
                            Present
                          </button>

                          <button
                            type="button"
                            className={`attendance-absent ${
                              student.status === 'Absent' ? 'active' : ''
                            }`}
                            disabled={isLocked || isSunday}
                            onClick={() => updateStatus(student._id, 'Absent')}
                          >
                            <XCircle size={16} />
                            Absent
                          </button>

                          {student.status === 'Not Marked' && (
                            <span className="attendance-unmarked">
                              Not Marked
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="attendance-footer">

            <button
              type="button"
              className="attendance-save-btn"
              onClick={saveAttendance}
              disabled={
                loading ||
                saving ||
                totalStudents === 0 ||
                isLocked ||
                isSunday
              }
            >
              {isLocked ? <Lock size={18} /> : <Save size={18} />}
              {saving
                ? 'Posting...'
                : isLocked
                  ? 'Attendance Locked'
                  : 'Post Attendance'}
            </button>

            {isLocked && (
              <button
                type="button"
                className="attendance-print-btn"
                onClick={handlePrint}
              >
                <Printer size={17} />
                Print Register
              </button>
            )}

            {message && (
              <p className="attendance-message">{message}</p>
            )}

          </div>

        </div>
      )}

      {!selectedPeriod && department && (
        <div className="attendance-content">
          <p className="attendance-empty">
            Select a scheduled period above to open its attendance register.
          </p>
        </div>
      )}

    </div>
  );
}

export default Attendance;
