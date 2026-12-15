
import { useEffect, useMemo, useState } from 'react'
import {
  FileBarChart,
  Users,
  GraduationCap,
  CalendarCheck,
  TrendingUp,
  Download,
  Printer,
  Search,
  BookOpen
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Reports.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

function getPercentage(mark) {
  const maxMarks = Number(mark.maxMarks) || 0

  if (!maxMarks) return 0

  return (Number(mark.marksObtained) / maxMarks) * 100
}

function getGrade(percentage) {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= 50) return 'D'
  return 'F'
}

function Reports({ user, token, onNavigate, onLogout }) {
  const [students, setStudents] = useState([])
  const [marks, setMarks] = useState([])
  const [attendance, setAttendance] = useState([])

  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [search, setSearch] = useState('')

  const [loadingStudents, setLoadingStudents] = useState(true)
  const [loadingReport, setLoadingReport] = useState(false)

  const [error, setError] = useState('')

  // Load students and marks from backend
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingStudents(true)
        setError('')

        const headers = {
          Authorization: `Bearer ${token}`
        }

        const [studentsResponse, marksResponse] = await Promise.all([
          fetch(`${API_URL}/students`, { headers }),
          fetch(`${API_URL}/marks`, { headers })
        ])

        if (!studentsResponse.ok) {
          throw new Error('Unable to load students. Please check your login.')
        }

        if (!marksResponse.ok) {
          throw new Error('Unable to load examination marks.')
        }

        const studentsData = await studentsResponse.json()
        const marksData = await marksResponse.json()

        setStudents(
          Array.isArray(studentsData)
            ? studentsData
            : studentsData.students || []
        )

        setMarks(
          Array.isArray(marksData)
            ? marksData
            : marksData.marks || []
        )

      } catch (err) {
        setError(err.message || 'Unable to load report data.')
      } finally {
        setLoadingStudents(false)
      }
    }

    if (token) {
      loadInitialData()
    } else {
      setLoadingStudents(false)
      setError('Authentication token is missing. Please log in again.')
    }
  }, [token])

  // Load selected student's attendance history
  useEffect(() => {
    const loadAttendance = async () => {
      if (!selectedStudentId) {
        setAttendance([])
        return
      }

      try {
        setLoadingReport(true)
        setError('')

        const response = await fetch(
          `${API_URL}/attendance/student/${selectedStudentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load attendance history.'
          )
        }

        setAttendance(data.attendance || [])

      } catch (err) {
        setAttendance([])
        setError(err.message || 'Unable to load attendance.')
      } finally {
        setLoadingReport(false)
      }
    }

    if (token && selectedStudentId) {
      loadAttendance()
    } else {
      setAttendance([])
    }
  }, [selectedStudentId, token])

  // Find selected student
  const selectedStudent = useMemo(
    () =>
      students.find(
        (student) => student._id === selectedStudentId
      ) || null,
    [students, selectedStudentId]
  )

  // Get marks belonging to selected student
  const studentMarks = useMemo(() => {
    if (!selectedStudent) return []

    return marks.filter((mark) => {
      return (
        String(mark.rollNumber || '').trim().toLowerCase() ===
        String(selectedStudent.studentId || '').trim().toLowerCase()
      )
    })
  }, [marks, selectedStudent])

  // Examination statistics
  const passedMarks = studentMarks.filter(
    (mark) => getPercentage(mark) >= 40
  )

  const failedMarks = studentMarks.filter(
    (mark) => getPercentage(mark) < 40
  )

  const averageMarks = studentMarks.length
    ? (
        studentMarks.reduce(
          (total, mark) => total + getPercentage(mark),
          0
        ) / studentMarks.length
      ).toFixed(1)
    : '0.0'

  const passPercentage = studentMarks.length
    ? Math.round(
        (passedMarks.length / studentMarks.length) * 100
      )
    : 0

  // Attendance statistics
  const totalPeriods = attendance.length

  const presentCount = attendance.filter(
    (record) => record.status === 'Present'
  ).length

  const absentCount = attendance.filter(
    (record) => record.status === 'Absent'
  ).length

  const attendancePercentage = totalPeriods
    ? Math.round((presentCount / totalPeriods) * 100)
    : 0

  // Monthly attendance summary
  const monthlySummary = useMemo(() => {
    const summary = {}

    attendance.forEach((record) => {
      const month = String(record.date || '').slice(0, 7)

      if (!month) return

      if (!summary[month]) {
        summary[month] = {
          month,
          total: 0,
          present: 0,
          absent: 0
        }
      }

      summary[month].total += 1

      if (record.status === 'Present') {
        summary[month].present += 1
      } else {
        summary[month].absent += 1
      }
    })

    return Object.values(summary).sort(
      (a, b) => b.month.localeCompare(a.month)
    )
  }, [attendance])

  // Yearly attendance summary
  const yearlySummary = useMemo(() => {
    const summary = {}

    attendance.forEach((record) => {
      const year = String(record.date || '').slice(0, 4)

      if (!year) return

      if (!summary[year]) {
        summary[year] = {
          year,
          total: 0,
          present: 0,
          absent: 0
        }
      }

      summary[year].total += 1

      if (record.status === 'Present') {
        summary[year].present += 1
      } else {
        summary[year].absent += 1
      }
    })

    return Object.values(summary).sort(
      (a, b) => b.year.localeCompare(a.year)
    )
  }, [attendance])

  // Search students
  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return students

    return students.filter((student) => {
      return (
        String(student.fullName || '').toLowerCase().includes(term) ||
        String(student.studentId || '').toLowerCase().includes(term) ||
        String(student.department || '').toLowerCase().includes(term)
      )
    })
  }, [students, search])

  // Export selected student's report as CSV
  const exportCSV = () => {
    if (!selectedStudent) {
      alert('Please select a student first.')
      return
    }

    const rows = [
      ['EXAMTRACK STUDENT REPORT'],
      ['Student Name', selectedStudent.fullName],
      ['Roll Number', selectedStudent.studentId],
      ['Email', selectedStudent.email],
      ['Department', selectedStudent.department],
      ['Year', selectedStudent.year],
      ['Semester', selectedStudent.semester],
      [],
      ['EXAMINATION RESULTS'],
      [
        'Subject',
        'Examination',
        'Marks Obtained',
        'Maximum Marks',
        'Percentage',
        'Grade',
        'Result'
      ],
      ...studentMarks.map((mark) => {
        const percentage = getPercentage(mark)

        return [
          mark.subject,
          mark.exam,
          mark.marksObtained,
          mark.maxMarks,
          percentage.toFixed(1) + '%',
          getGrade(percentage),
          percentage >= 40 ? 'Pass' : 'Fail'
        ]
      }),
      [],
      ['ATTENDANCE SUMMARY'],
      ['Total Recorded Periods', totalPeriods],
      ['Present', presentCount],
      ['Absent', absentCount],
      ['Attendance Percentage', attendancePercentage + '%'],
      [],
      [
        'ATTENDANCE HISTORY',
        'Subject',
        'Date',
        'Day',
        'Start Time',
        'End Time',
        'Room',
        'Status'
      ],
      ...attendance.map((record) => [
        '',
        record.subject?.subjectName ||
          record.timetableEntry?.subjectName ||
          'Subject unavailable',
        record.date,
        record.timetableEntry?.day || '',
        record.timetableEntry?.start || '',
        record.timetableEntry?.end || '',
        record.timetableEntry?.room || '',
        record.status
      ])
    ]

    const csvContent = rows
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? '').replace(/"/g, '""')}"`
          )
          .join(',')
      )
      .join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `ExamTrack-${selectedStudent.studentId}-Report.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  // Print selected student's report
  const handlePrint = () => {
    if (!selectedStudent) {
      alert('Please select a student first.')
      return
    }

    window.print()
  }

  return (
    <div className="reports-page">

      <main className="reports-main">

        {/* Page Header */}

        <div className="reports-header">

          <div className="reports-heading-group">

            <NavigationMenu
              currentPage="reports"
              onNavigate={onNavigate}
              onLogout={onLogout}
            />

            <div>
              <p className="reports-eyebrow">
                ACADEMIC ANALYTICS
              </p>

              <h1>Reports Management</h1>

              <p className="reports-subtitle">
                View complete academic and attendance reports for individual students.
              </p>
            </div>

          </div>

          <div className="reports-actions">

            <button
              className="reports-print-button"
              onClick={handlePrint}
              disabled={!selectedStudent || loadingReport}
            >
              <Printer size={17} />
              Print
            </button>

            <button
              className="reports-export-button"
              onClick={exportCSV}
              disabled={!selectedStudent || loadingReport}
            >
              <Download size={17} />
              Export CSV
            </button>

          </div>

        </div>

        {/* Student Selection */}

        <section className="reports-table-section reports-student-selector">

          <div className="reports-table-heading">

            <div>
              <h2>Select Student</h2>

              <p>
                Search by name, roll number or department.
              </p>
            </div>

            <Search size={22} />

          </div>

          <div className="reports-filters">

            {/* Student dropdown in the middle */}

            <select
              value={selectedStudentId}
              onChange={(event) =>
                setSelectedStudentId(event.target.value)
              }
              disabled={loadingStudents}
            >

              <option value="">
                {loadingStudents
                  ? 'Loading students...'
                  : 'Select a student'}
              </option>

              {filteredStudents.map((student) => (
                <option
                  key={student._id}
                  value={student._id}
                >
                  {student.fullName} ({student.studentId})
                </option>
              ))}

            </select>

            {/* Search box on the right */}

            <div className="reports-search">

              <Search size={18} />

              <input
                type="text"
                placeholder="Search student..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

            </div>

          </div>

          {error && (
            <p className="reports-no-data">
              {error}
            </p>
          )}

          {loadingStudents && (
            <p className="reports-no-data">
              Loading student records...
            </p>
          )}

          {!loadingStudents && students.length === 0 && (
            <p className="reports-no-data">
              No students found. Add students in Student Management first.
            </p>
          )}

          {!loadingStudents &&
            search.trim() &&
            filteredStudents.length === 0 && (
              <p className="reports-no-data">
                No students match your search.
              </p>
            )}

        </section>

        {/* Selected Student Report */}

        {selectedStudent && (
          <>

            {loadingReport && (
              <p className="reports-no-data">
                Loading selected student's attendance history...
              </p>
            )}

            {/* Student Information */}

            <section className="reports-overview reports-student-profile">

              <div className="reports-overview-card">

                <div className="reports-overview-heading">

                  <div>
                    <h2>Student Information</h2>
                    <p>Personal and academic details</p>
                  </div>

                  <Users size={22} />

                </div>

                <div className="reports-result-numbers">

                  <div>
                    <span>Full Name</span>
                    <strong>{selectedStudent.fullName}</strong>
                  </div>

                  <div>
                    <span>Roll Number</span>
                    <strong>{selectedStudent.studentId}</strong>
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{selectedStudent.email || '-'}</strong>
                  </div>

                  <div>
                    <span>Department</span>
                    <strong>{selectedStudent.department || '-'}</strong>
                  </div>

                  <div>
                    <span>Year</span>
                    <strong>{selectedStudent.year || '-'}</strong>
                  </div>

                  <div>
                    <span>Semester</span>
                    <strong>{selectedStudent.semester || '-'}</strong>
                  </div>

                </div>

              </div>

            </section>

            {/* Statistics */}

            <section className="reports-stats">

              <div className="reports-stat-card">

                <div className="reports-stat-icon purple">
                  <BookOpen size={23} />
                </div>

                <div>
                  <h3>{studentMarks.length}</h3>
                  <p>Examination Records</p>
                </div>

              </div>

              <div className="reports-stat-card">

                <div className="reports-stat-icon green">
                  <GraduationCap size={23} />
                </div>

                <div>
                  <h3>{passPercentage}%</h3>
                  <p>Pass Percentage</p>
                </div>

              </div>

              <div className="reports-stat-card">

                <div className="reports-stat-icon blue">
                  <TrendingUp size={23} />
                </div>

                <div>
                  <h3>{averageMarks}%</h3>
                  <p>Average Marks</p>
                </div>

              </div>

              <div className="reports-stat-card">

                <div className="reports-stat-icon orange">
                  <CalendarCheck size={23} />
                </div>

                <div>
                  <h3>{attendancePercentage}%</h3>
                  <p>Attendance Percentage</p>
                </div>

              </div>

            </section>

            {/* Examination and Attendance Overview */}

            <section className="reports-overview">

              <div className="reports-overview-card">

                <div className="reports-overview-heading">

                  <div>
                    <h2>Examination Summary</h2>
                    <p>Selected student's examination performance</p>
                  </div>

                  <FileBarChart size={22} />

                </div>

                <div className="reports-result-numbers">

                  <div>
                    <span className="reports-result-dot pass-dot"></span>
                    <span>Passed</span>
                    <strong>{passedMarks.length}</strong>
                  </div>

                  <div>
                    <span className="reports-result-dot fail-dot"></span>
                    <span>Failed</span>
                    <strong>{failedMarks.length}</strong>
                  </div>

                </div>

                <div className="reports-progress-track">
                  <div
                    className="reports-progress-pass"
                    style={{ width: `${passPercentage}%` }}
                  ></div>
                </div>

                <p className="reports-progress-label">
                  {passPercentage}% pass rate across saved examination records.
                </p>

              </div>

              <div className="reports-overview-card">

                <div className="reports-overview-heading">

                  <div>
                    <h2>Attendance Summary</h2>
                    <p>Recorded timetable periods</p>
                  </div>

                  <CalendarCheck size={22} />

                </div>

                <div className="reports-attendance-number">
                  {attendancePercentage}%
                </div>

                <div className="reports-progress-track">
                  <div
                    className="reports-progress-attendance"
                    style={{ width: `${attendancePercentage}%` }}
                  ></div>
                </div>

                <p className="reports-progress-label">
                  {presentCount} present and {absentCount} absent out of {totalPeriods} recorded periods.
                </p>

              </div>

            </section>

            {/* Examination Performance */}

            <section className="reports-table-section">

              <div className="reports-table-heading">

                <div>
                  <h2>Examination Performance</h2>
                  <p>All saved subject marks and examination grades.</p>
                </div>

                <BookOpen size={22} />

              </div>

              <div className="reports-table-wrapper">

                <table className="reports-table">

                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Examination</th>
                      <th>Marks</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Result</th>
                    </tr>
                  </thead>

                  <tbody>

                    {studentMarks.length > 0 ? (
                      studentMarks.map((mark) => {
                        const percentage = getPercentage(mark)
                        const passed = percentage >= 40

                        return (
                          <tr key={mark._id}>

                            <td className="reports-student-name">
                              {mark.subject}
                            </td>

                            <td>{mark.exam}</td>

                            <td>
                              <strong>
                                {mark.marksObtained}/{mark.maxMarks}
                              </strong>
                            </td>

                            <td>{percentage.toFixed(1)}%</td>

                            <td>
                              <strong>{getGrade(percentage)}</strong>
                            </td>

                            <td>
                              <span
                                className={
                                  passed
                                    ? 'reports-status-pass'
                                    : 'reports-status-fail'
                                }
                              >
                                {passed ? 'Pass' : 'Fail'}
                              </span>
                            </td>

                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan="6" className="reports-no-data">
                          No saved examination marks found for this student.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

              <div className="reports-table-footer">
                Total examination records: {studentMarks.length}
              </div>

            </section>

            {/* Monthly Attendance */}

            <section className="reports-table-section">

              <div className="reports-table-heading">

                <div>
                  <h2>Monthly Attendance Summary</h2>
                  <p>Attendance totals for each month.</p>
                </div>

                <CalendarCheck size={22} />

              </div>

              <div className="reports-table-wrapper">

                <table className="reports-table">

                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Total Periods</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>

                  <tbody>

                    {monthlySummary.length > 0 ? (
                      monthlySummary.map((item) => (
                        <tr key={item.month}>
                          <td>{item.month}</td>
                          <td>{item.total}</td>
                          <td>{item.present}</td>
                          <td>{item.absent}</td>
                          <td>
                            {Math.round(
                              (item.present / item.total) * 100
                            )}%
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="reports-no-data">
                          No attendance history available.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </section>

            {/* Yearly Attendance */}

            <section className="reports-table-section">

              <div className="reports-table-heading">

                <div>
                  <h2>Yearly Attendance Summary</h2>
                  <p>Attendance totals for each academic year.</p>
                </div>

                <TrendingUp size={22} />

              </div>

              <div className="reports-table-wrapper">

                <table className="reports-table">

                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Total Periods</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>

                  <tbody>

                    {yearlySummary.length > 0 ? (
                      yearlySummary.map((item) => (
                        <tr key={item.year}>
                          <td>{item.year}</td>
                          <td>{item.total}</td>
                          <td>{item.present}</td>
                          <td>{item.absent}</td>
                          <td>
                            {Math.round(
                              (item.present / item.total) * 100
                            )}%
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="reports-no-data">
                          No yearly attendance records available.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </section>

            {/* Complete Attendance History */}

            <section className="reports-table-section">

              <div className="reports-table-heading">

                <div>
                  <h2>Complete Attendance History</h2>
                  <p>
                    Every saved attendance entry, including individual timetable periods.
                  </p>
                </div>

                <CalendarCheck size={22} />

              </div>

              <div className="reports-table-wrapper">

                <table className="reports-table">

                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Day</th>
                      <th>Subject</th>
                      <th>Period</th>
                      <th>Faculty</th>
                      <th>Room</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {attendance.length > 0 ? (
                      attendance.map((record) => (
                        <tr key={record._id}>

                          <td>{record.date}</td>

                          <td>
                            {record.timetableEntry?.day || '-'}
                          </td>

                          <td className="reports-student-name">
                            {
                              record.subject?.subjectName ||
                              record.timetableEntry?.subjectName ||
                              'Subject unavailable'
                            }
                          </td>

                          <td>
                            {record.timetableEntry
                              ? `${record.timetableEntry.start} - ${record.timetableEntry.end}`
                              : '-'}
                          </td>

                          <td>
                            {record.timetableEntry?.faculty || '-'}
                          </td>

                          <td>
                            {record.timetableEntry?.room || '-'}
                          </td>

                          <td>
                            <span
                              className={
                                record.status === 'Present'
                                  ? 'reports-attendance-good'
                                  : 'reports-attendance-low'
                              }
                            >
                              {record.status}
                            </span>
                          </td>

                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="reports-no-data">
                          No attendance records found for this student.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

              <div className="reports-table-footer">
                Total recorded attendance periods: {totalPeriods}
              </div>

            </section>

          </>
        )}

        {!selectedStudent && !loadingStudents && (
          <section className="reports-table-section">

            <p className="reports-no-data">
              Select a student above to view their complete academic report.
            </p>

          </section>
        )}

      </main>

    </div>
  )
}

export default Reports
