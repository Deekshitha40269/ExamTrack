
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Plus,
  Trash2,
  Clock,
  BookOpen,
  MapPin,
  User,
  X
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Timetable.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

const departments = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Electrical',
  'Mechanical',
  'Civil',
  'AIDS'
]

const emptyForm = {
  day: 'Monday',
  subjectId: '',
  department: '',
  year: '1',
  faculty: '',
  room: '',
  start: '',
  end: ''
}

function Timetable({ user, token, onNavigate, onLogout }) {
  const [timetable, setTimetable] = useState([])
  const [subjects, setSubjects] = useState([])

  const [selectedDay, setSelectedDay] = useState('Monday')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState(emptyForm)

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [subjectsLoading, setSubjectsLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Subjects belonging to the selected department
  const filteredSubjects = subjects.filter(subject =>
    subject.department?.trim().toLowerCase() ===
      formData.department.trim().toLowerCase()
  )

  // Load subjects directly from Subject Management
  const loadSubjects = async () => {
    try {
      setSubjectsLoading(true)

      const response = await fetch(`${API_URL}/subjects`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load subjects.')
      }

      // Only active subjects are available for scheduling
      const activeSubjects = Array.isArray(data)
        ? data.filter(subject => subject.isActive !== false)
        : []

      setSubjects(activeSubjects)

    } catch (error) {
      setMessage(error.message || 'Unable to load subjects.')
    } finally {
      setSubjectsLoading(false)
    }
  }

  // Load existing timetable entries
  const loadTimetable = async () => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/timetable`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load timetable.')
      }

      setTimetable(Array.isArray(data) ? data : [])

    } catch (error) {
      setMessage(error.message || 'Unable to load timetable.')
    } finally {
      setLoading(false)
    }
  }

  // Load both modules
  const loadData = async () => {
    setMessage('')
    await Promise.all([
      loadSubjects(),
      loadTimetable()
    ])
  }

  useEffect(() => {
    if (token) {
      loadData()
    } else {
      setLoading(false)
      setMessage('Please log in to view the timetable.')
    }
  }, [token])

  // Filter classes by selected day
  const filteredTimetable = timetable
    .filter(item => item.day === selectedDay)
    .sort((a, b) => a.start.localeCompare(b.start))

  // Handle form changes
  const handleChange = event => {
    const { name, value } = event.target

    if (name === 'department') {
      setFormData(previous => ({
        ...previous,
        department: value,
        subjectId: ''
      }))
      return
    }

    if (name === 'subjectId') {
      const selectedSubject = subjects.find(
        subject => subject._id === value
      )

      setFormData(previous => ({
        ...previous,
        subjectId: value,
        department: selectedSubject?.department || previous.department
      }))
      return
    }

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))
  }

  // Open schedule form
  const handleOpenForm = async () => {
    setFormData(emptyForm)
    setMessage('')
    setShowForm(true)

    // Refresh subjects when opening the form
    await loadSubjects()
  }

  // Close schedule form
  const handleCloseForm = () => {
    setShowForm(false)
    setFormData(emptyForm)
    setMessage('')
  }

  // Add schedule
  const handleAdd = async event => {
    event.preventDefault()

    if (!formData.department || !formData.subjectId) {
      setMessage('Please select a department and subject.')
      return
    }

    if (!formData.start || !formData.end ||
        formData.end <= formData.start) {
      setMessage('End time must be later than start time.')
      return
    }

    try {
      setSaving(true)
      setMessage('')

      const selectedSubject = subjects.find(
        subject => subject._id === formData.subjectId
      )

      if (!selectedSubject) {
        throw new Error('Please select a valid active subject.')
      }

      const payload = {
        day: formData.day,
        subjectId: formData.subjectId,
        department: formData.department,
        year: Number(formData.year),
        faculty: formData.faculty.trim(),
        room: formData.room.trim(),
        start: formData.start,
        end: formData.end
      }

      const response = await fetch(`${API_URL}/timetable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save schedule.')
      }

      setTimetable(previous => [
        ...previous,
        data.timetable
      ])

      setSelectedDay(formData.day)
      setFormData(emptyForm)
      setShowForm(false)
      setMessage('Schedule added successfully!')

    } catch (error) {
      setMessage(error.message || 'Unable to save schedule.')
    } finally {
      setSaving(false)
    }
  }

  // Delete schedule
  const handleDelete = async id => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this class schedule?'
    )

    if (!confirmed) return

    try {
      setMessage('')

      const response = await fetch(`${API_URL}/timetable/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete schedule.')
      }

      setTimetable(previous =>
        previous.filter(item => item._id !== id)
      )

      setMessage('Schedule deleted successfully!')

    } catch (error) {
      setMessage(error.message || 'Unable to delete schedule.')
    }
  }

  return (
    <div className="timetable-page">

      <main className="timetable-main">

        {/* Page Header */}
        <div className="timetable-header">

          <div className="timetable-heading-group">

            <NavigationMenu
              currentPage="timetable"
              onNavigate={onNavigate}
              onLogout={onLogout}
            />

            <div>
              <p className="timetable-eyebrow">
                ACADEMIC SCHEDULE
              </p>

              <h1>Timetable Management</h1>

              <p className="timetable-subtitle">
                Organize and manage your weekly class schedule.
              </p>
            </div>

          </div>

          <button
            className="timetable-add-button"
            onClick={handleOpenForm}
          >
            <Plus size={19} />
            Add Schedule
          </button>

        </div>

        {/* Statistics */}
        <div className="timetable-stats">

          <div className="timetable-stat-card">
            <div className="timetable-stat-icon">
              <CalendarDays size={22} />
            </div>

            <div>
              <h3>{timetable.length}</h3>
              <p>Total Classes</p>
            </div>
          </div>

          <div className="timetable-stat-card">
            <div className="timetable-stat-icon">
              <BookOpen size={22} />
            </div>

            <div>
              <h3>
                {new Set(
                  timetable.map(item => item.subjectCode)
                ).size}
              </h3>
              <p>Subjects</p>
            </div>
          </div>

          <div className="timetable-stat-card">
            <div className="timetable-stat-icon">
              <CalendarDays size={22} />
            </div>

            <div>
              <h3>
                {new Set(
                  timetable.map(item => item.day)
                ).size}
              </h3>
              <p>Active Days</p>
            </div>
          </div>

        </div>

        {message && (
          <div className="timetable-message" role="status">
            {message}
          </div>
        )}

        {/* Weekly Schedule */}
        <section className="timetable-content">

          <div className="timetable-section-heading">
            <div>
              <h2>Weekly Schedule</h2>
              <p>Select a day to view its classes.</p>
            </div>
          </div>

          <div className="timetable-day-tabs">

            {days.map(day => (
              <button
                key={day}
                className={
                  selectedDay === day
                    ? 'timetable-day active'
                    : 'timetable-day'
                }
                onClick={() => setSelectedDay(day)}
              >
                {day}
              </button>
            ))}

          </div>

          <div className="timetable-list">

            {loading ? (

              <div className="timetable-empty">
                <CalendarDays size={42} />
                <h3>Loading timetable...</h3>
                <p>Please wait while we load your schedule.</p>
              </div>

            ) : filteredTimetable.length > 0 ? (

              filteredTimetable.map(item => (
                <div
                  className="timetable-class-card"
                  key={item._id}
                >

                  <div className="timetable-time">
                    <Clock size={18} />
                    <strong>{item.start}</strong>
                    <span>to {item.end}</span>
                  </div>

                  <div className="timetable-class-details">

                    <h3>{item.subjectName}</h3>

                    <span className="timetable-subject-code">
                      {item.subjectCode}
                    </span>

                    <div className="timetable-class-info">
                      <span>
                        <User size={15} />
                        {item.faculty}
                      </span>

                      <span>
                        <MapPin size={15} />
                        {item.room}
                      </span>
                    </div>

                    <div className="timetable-class-info">
                      <span>{item.department}</span>
                      <span>Year {item.year}</span>
                    </div>

                  </div>

                  <button
                    className="timetable-delete-button"
                    onClick={() => handleDelete(item._id)}
                    aria-label={`Delete ${item.subjectName}`}
                    title="Delete schedule"
                  >
                    <Trash2 size={18} />
                  </button>

                </div>
              ))

            ) : (

              <div className="timetable-empty">
                <CalendarDays size={42} />
                <h3>No classes scheduled</h3>
                <p>
                  There are no classes for {selectedDay}.
                  Add a schedule to get started.
                </p>
              </div>

            )}

          </div>

        </section>

      </main>

      {/* Add Schedule Modal */}
      {showForm && (

        <div className="timetable-modal-overlay">

          <div className="timetable-modal">

            <div className="timetable-modal-header">

              <div>
                <h2>Add Class Schedule</h2>
                <p>Enter the details of the new class.</p>
              </div>

              <button
                type="button"
                onClick={handleCloseForm}
                className="timetable-close-button"
                aria-label="Close form"
              >
                <X size={21} />
              </button>

            </div>

            <form onSubmit={handleAdd}>

              <label htmlFor="day">Day</label>

              <select
                id="day"
                name="day"
                value={formData.day}
                onChange={handleChange}
                required
              >
                {days.map(day => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>

              <label htmlFor="department">Department</label>

              <select
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              >
                <option value="">Select Department</option>

                {departments.map(department => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>

              <label htmlFor="subjectId">Subject Name</label>

              <select
                id="subjectId"
                name="subjectId"
                value={formData.subjectId}
                onChange={handleChange}
                disabled={!formData.department || subjectsLoading}
                required
              >
                <option value="">
                  {subjectsLoading
                    ? 'Loading subjects...'
                    : 'Select Subject'}
                </option>

                {filteredSubjects.map(subject => (
                  <option
                    key={subject._id}
                    value={subject._id}
                  >
                    {subject.subjectName} ({subject.subjectCode})
                  </option>
                ))}

              </select>

              {formData.department &&
                !subjectsLoading &&
                filteredSubjects.length === 0 && (
                  <p>
                    No active subjects are saved for this department.
                  </p>
                )}

              <label htmlFor="year">Academic Year</label>

              <select
                id="year"
                name="year"
                value={formData.year}
                onChange={handleChange}
                required
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>

              <label htmlFor="faculty">Faculty Name</label>

              <input
                id="faculty"
                name="faculty"
                type="text"
                placeholder="Enter faculty name"
                value={formData.faculty}
                onChange={handleChange}
                required
              />

              <label htmlFor="room">Classroom</label>

              <input
                id="room"
                name="room"
                type="text"
                placeholder="Example: Room 101"
                value={formData.room}
                onChange={handleChange}
                required
              />

              <div className="timetable-time-inputs">

                <div>
                  <label htmlFor="start">Start Time</label>

                  <input
                    id="start"
                    name="start"
                    type="time"
                    value={formData.start}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="end">End Time</label>

                  <input
                    id="end"
                    name="end"
                    type="time"
                    value={formData.end}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              <div className="timetable-form-actions">

                <button
                  type="button"
                  className="timetable-cancel-button"
                  onClick={handleCloseForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="timetable-save-button"
                  disabled={
                    saving ||
                    !formData.subjectId ||
                    subjectsLoading
                  }
                >
                  <Plus size={17} />
                  {saving ? 'Saving...' : 'Add Schedule'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default Timetable
