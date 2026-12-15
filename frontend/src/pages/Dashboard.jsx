
import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Award,
  BarChart3,
  Bell,
  Search,
  LogOut,
  CalendarDays,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  GraduationCap
} from 'lucide-react'

import './Dashboard.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

function Dashboard({ onLogout, onNavigate, user, token }) {
  const fullName = user?.fullName || 'User'
  const role = user?.role || 'Student'

  const initials = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const [students, setStudents] = useState([])
  const [subjects, setSubjects] = useState([])
  const [exams, setExams] = useState([])
  const [marks, setMarks] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    { name: 'Students', icon: Users, page: 'students' },
    { name: 'Subjects', icon: BookOpen, page: 'subjects' },
    { name: 'Examinations', icon: ClipboardList, page: 'examinations' },
    { name: 'Marks Management', icon: Award, page: 'marks' },
    { name: 'Results', icon: BarChart3, page: 'results' },
    { name: 'Attendance', icon: CheckCircle2, page: 'attendance' },
    { name: 'Timetable', icon: CalendarDays, page: 'timetable' },
    { name: 'Reports', icon: BarChart3, page: 'reports' }
  ]

  // Fetch real data from MongoDB through backend APIs
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!token) {
        setError('Please log in again to load dashboard data.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const headers = {
          Authorization: `Bearer ${token}`
        }

        const endpoints = [
          `${API_URL}/students`,
          `${API_URL}/subjects`,
          `${API_URL}/examinations`,
          `${API_URL}/marks`
        ]

        const responses = await Promise.all(
          endpoints.map((url) =>
            fetch(url, { headers })
          )
        )

        const failedResponse = responses.find(
          (response) => !response.ok
        )

        if (failedResponse) {
          const data = await failedResponse.json().catch(() => ({}))
          throw new Error(
            data.message || 'Unable to load dashboard information.'
          )
        }

        const [studentData, subjectData, examData, markData] =
          await Promise.all(
            responses.map((response) => response.json())
          )

        setStudents(
          Array.isArray(studentData)
            ? studentData
            : studentData.students || []
        )

        setSubjects(
          Array.isArray(subjectData)
            ? subjectData
            : subjectData.subjects || []
        )

        setExams(
          Array.isArray(examData)
            ? examData
            : examData.examinations || []
        )

        setMarks(
          Array.isArray(markData)
            ? markData
            : markData.marks || []
        )

      } catch (err) {
        setError(err.message || 'Unable to connect to the backend.')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [token])

  // Upcoming examinations from saved records
  const upcomingExams = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)

    return exams
      .filter((exam) =>
        exam.date >= today && exam.status === 'Scheduled'
      )
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5)
  }, [exams])

  // Dashboard statistics
  const stats = [
    {
      title: 'Total Students',
      value: loading ? '...' : students.length,
      change: 'Saved student records',
      icon: Users,
      color: 'purple',
      page: 'students'
    },
    {
      title: 'Total Subjects',
      value: loading ? '...' : subjects.length,
      change: 'Saved subject records',
      icon: BookOpen,
      color: 'blue',
      page: 'subjects'
    },
    {
      title: 'Upcoming Exams',
      value: loading ? '...' : upcomingExams.length,
      change: 'Scheduled examinations',
      icon: ClipboardList,
      color: 'orange',
      page: 'examinations'
    },
    {
      title: 'Results Records',
      value: loading ? '...' : marks.length,
      change: 'Saved marks entries',
      icon: Award,
      color: 'green',
      page: 'results'
    }
  ]

  // Build recent activities from actual saved records
  const recentActivities = useMemo(() => {
    const activities = []

    students.forEach((student) => {
      activities.push({
        title: 'Student record',
        description: `${student.fullName} (${student.studentId})`,
        date: student.createdAt,
        icon: Users
      })
    })

    exams.forEach((exam) => {
      activities.push({
        title: 'Examination scheduled',
        description: `${exam.examType || ''} ${exam.subject} - ${exam.code}`,
        date: exam.createdAt,
        icon: CalendarDays
      })
    })

    marks.forEach((mark) => {
      activities.push({
        title: 'Marks record saved',
        description: `${mark.studentName} - ${mark.subject}`,
        date: mark.createdAt,
        icon: CheckCircle2
      })
    })

    return activities
      .filter((item) => item.date)
      .sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      )
      .slice(0, 5)
  }, [students, exams, marks])

  const formatDate = (date) => {
    if (!date) return '-'

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const formatTime = (time) => {
    if (!time) return '-'

    const [hours, minutes] = time.split(':')
    const date = new Date()

    date.setHours(Number(hours), Number(minutes))

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatActivityTime = (date) => {
    if (!date) return ''

    const activityDate = new Date(date)

    if (Number.isNaN(activityDate.getTime())) return ''

    return activityDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Search dashboard records
  const handleSearch = (event) => {
    setSearch(event.target.value)
  }

  const searchItems = [
    ...menuItems,
    ...students.map((student) => ({
      name: student.fullName,
      page: 'students'
    })),
    ...subjects.map((subject) => ({
      name: subject.subjectName,
      page: 'subjects'
    })),
    ...exams.map((exam) => ({
      name: `${exam.code} ${exam.subject}`,
      page: 'examinations'
    }))
  ]

  const searchResults = search.trim()
    ? searchItems.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
      ).slice(0, 8)
    : []

  return (
    <div className="dashboard-layout">

      {/* Sidebar */}

      <aside className="dashboard-sidebar">

        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">
            <GraduationCap size={25} />
          </div>
          <span>ExamTrack</span>
        </div>

        <div className="sidebar-section-title">
          MAIN MENU
        </div>

        <nav className="dashboard-nav">
          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.page}
                className={`sidebar-link ${
                  item.page === 'dashboard' ? 'active' : ''
                }`}
                onClick={() => onNavigate(item.page)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-user">
            <div className="user-avatar">
              {initials}
            </div>

            <div className="user-details">
              <strong>{fullName}</strong>
              <span>{role}</span>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={onLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>

        </div>
      </aside>

      {/* Main Content */}

      <main className="dashboard-main">

        {/* Top Header */}

        <header className="dashboard-topbar">

          <div className="dashboard-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search students, subjects, exams..."
              value={search}
              onChange={handleSearch}
            />

            {searchResults.length > 0 && (
              <div className="dashboard-search-results">
                {searchResults.map((item, index) => (
                  <button
                    key={`${item.page}-${item.name}-${index}`}
                    onClick={() => {
                      onNavigate(item.page)
                      setSearch('')
                    }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="dashboard-topbar-right">

            <button
              className="notification-button"
              title="Notifications"
              onClick={() =>
                alert(
                  upcomingExams.length
                    ? `You have ${upcomingExams.length} upcoming examinations.`
                    : 'No upcoming examinations.'
                )
              }
            >
              <Bell size={20} />
              {upcomingExams.length > 0 && <span></span>}
            </button>

            <div className="topbar-user">
              <div className="user-avatar">
                {initials}
              </div>

              <div className="user-details">
                <strong>{fullName}</strong>
                <span>{role}</span>
              </div>
            </div>

          </div>
        </header>

        {/* Dashboard Content */}

        <div className="dashboard-content">

          <div className="dashboard-welcome">

            <div>
              <p className="dashboard-eyebrow">
                OVERVIEW
              </p>

              <h1>Dashboard</h1>

              <p>
                Welcome back, {fullName}! Here's what's happening with your institution.
              </p>
            </div>

            <button
              className="dashboard-primary-btn"
              onClick={() => onNavigate('examinations')}
            >
              <CalendarDays size={18} />
              View Examinations
            </button>

          </div>

          {error && (
            <div style={{
              padding: '12px 16px',
              marginBottom: '18px',
              borderRadius: '9px',
              background: '#fee2e2',
              color: '#b91c1c'
            }}>
              {error}
            </div>
          )}

          {/* Statistics */}

          <div className="dashboard-stats">

            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <button
                  type="button"
                  className="dashboard-stat-card"
                  key={stat.title}
                  onClick={() => onNavigate(stat.page)}
                >
                  <div className={`stat-icon ${stat.color}`}>
                    <Icon size={22} />
                  </div>

                  <div className="stat-info">
                    <p>{stat.title}</p>
                    <h2>{stat.value}</h2>
                    <span>{stat.change}</span>
                  </div>

                  <ArrowUpRight
                    className="stat-arrow"
                    size={19}
                  />
                </button>
              )
            })}

          </div>

          {/* Main Panels */}

          <div className="dashboard-grid">

            {/* Upcoming Examinations */}

            <section className="dashboard-panel">

              <div className="panel-header">
                <div>
                  <h2>Upcoming Examinations</h2>
                  <p>Keep track of scheduled examinations.</p>
                </div>

                <button
                  className="panel-view-btn"
                  onClick={() => onNavigate('examinations')}
                >
                  View all
                </button>
              </div>

              <div className="exam-list">

                {loading ? (
                  <p>Loading examinations...</p>
                ) : upcomingExams.length > 0 ? (
                  upcomingExams.map((exam) => (
                    <div className="exam-item" key={exam._id}>

                      <div className="exam-icon">
                        <BookOpen size={19} />
                      </div>

                      <div className="exam-details">
                        <strong>{exam.subject}</strong>
                        <span>
                          {exam.code} {exam.examType ? `• ${exam.examType}` : ''}
                        </span>
                      </div>

                      <div className="exam-date">
                        <strong>{formatDate(exam.date)}</strong>
                        <span>
                          <Clock size={13} />
                          {formatTime(exam.time)}
                        </span>
                      </div>

                      <span className="exam-status">
                        {exam.status}
                      </span>

                    </div>
                  ))
                ) : (
                  <p className="dashboard-empty">
                    No upcoming examinations found.
                  </p>
                )}

              </div>

            </section>

            {/* Recent Activities */}

            <section className="dashboard-panel">

              <div className="panel-header">
                <div>
                  <h2>Recent Activity</h2>
                  <p>Latest saved records.</p>
                </div>
              </div>

              <div className="activity-list">

                {loading ? (
                  <p>Loading activities...</p>
                ) : recentActivities.length > 0 ? (
                  recentActivities.map((activity, index) => {
                    const Icon = activity.icon

                    return (
                      <div
                        className="activity-item"
                        key={`${activity.title}-${index}`}
                      >
                        <div className="activity-icon">
                          <Icon size={18} />
                        </div>

                        <div className="activity-details">
                          <strong>{activity.title}</strong>
                          <span>{activity.description}</span>
                        </div>

                        <small>
                          {formatActivityTime(activity.date)}
                        </small>
                      </div>
                    )
                  })
                ) : (
                  <p className="dashboard-empty">
                    No recent activity available.
                  </p>
                )}

              </div>

            </section>

          </div>

          {/* Quick Access */}

          <section className="quick-access-section">

            <div className="panel-header">
              <div>
                <h2>Quick Access</h2>
                <p>Go directly to important modules.</p>
              </div>
            </div>

            <div className="quick-access-grid">

              <button onClick={() => onNavigate('students')}>
                <Users size={21} />
                <span>Manage Students</span>
              </button>

              <button onClick={() => onNavigate('subjects')}>
                <BookOpen size={21} />
                <span>Manage Subjects</span>
              </button>

              <button onClick={() => onNavigate('examinations')}>
                <ClipboardList size={21} />
                <span>Manage Examinations</span>
              </button>

              <button onClick={() => onNavigate('marks')}>
                <Award size={21} />
                <span>Manage Marks</span>
              </button>

              <button onClick={() => onNavigate('results')}>
                <BarChart3 size={21} />
                <span>View Results</span>
              </button>

              <button onClick={() => onNavigate('attendance')}>
                <CheckCircle2 size={21} />
                <span>Manage Attendance</span>
              </button>

              <button onClick={() => onNavigate('timetable')}>
                <CalendarDays size={21} />
                <span>View Timetable</span>
              </button>

              <button onClick={() => onNavigate('reports')}>
                <BarChart3 size={21} />
                <span>View Reports</span>
              </button>

            </div>

          </section>

        </div>

      </main>

    </div>
  )
}

export default Dashboard
