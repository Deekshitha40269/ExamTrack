
import { useEffect, useState } from 'react'
import {
  Search,
  Plus,
  ClipboardList,
  Eye,
  Pencil,
  Trash2,
  CalendarDays,
  Clock,
  BookOpen
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Examinations.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

const EXAM_TYPES = ['Mid-1', 'Mid-2', 'Sem']
const DURATIONS = ['1', '2', '3', '4', '5', '6', '7', '8']
const MAX_MARKS_OPTIONS = ['25', '50', '75', '100']
const STATUSES = ['Scheduled', 'Completed', 'Cancelled']

function semesterLabel(value) {
  const number = Number(value)

  if (!number || number < 1 || number > 8) return ''

  const suffix =
    number === 1 ? 'st' :
    number === 2 ? 'nd' :
    number === 3 ? 'rd' : 'th'

  return `${number}${suffix} Semester`
}

function Examinations({ onNavigate, onLogout, token }) {
  const emptyForm = {
    code: '',
    examType: 'Mid-1',
    subject: '',
    department: '',
    semester: '',
    date: '',
    time: '',
    duration: '3',
    maxMarks: '100',
    status: 'Scheduled'
  }

  const [exams, setExams] = useState([])
  const [subjects, setSubjects] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewExam, setViewExam] = useState(null)
  const [formData, setFormData] = useState(emptyForm)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Authenticated API requests
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }

  // Load examinations and saved subjects
  const fetchData = async () => {
    if (!token) {
      setLoading(false)
      setError('Please log in again to view examinations.')
      return
    }

    try {
      setLoading(true)
      setError('')

      const [examData, subjectData] = await Promise.all([
        apiRequest(`${API_URL}/examinations`),
        apiRequest(`${API_URL}/subjects`)
      ])

      setExams(Array.isArray(examData) ? examData : [])

      const activeSubjects = Array.isArray(subjectData)
        ? subjectData.filter((subject) => subject.isActive !== false)
        : subjectData.subjects || []

      setSubjects(activeSubjects)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [token])

  // Search examinations
  const filteredExams = exams.filter((exam) =>
    `${exam.code} ${exam.examType || ''} ${exam.subject} ${exam.department} ${exam.semester}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  // Update ordinary form fields
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  // Select a saved subject and automatically fill department/semester
  const handleSubjectChange = (event) => {
    const selectedSubject = subjects.find(
      (subject) => subject._id === event.target.value
    )

    if (!selectedSubject) {
      setFormData((previous) => ({
        ...previous,
        subject: '',
        department: '',
        semester: ''
      }))
      return
    }

    setFormData((previous) => ({
      ...previous,
      subject: selectedSubject.subjectName,
      department: selectedSubject.department,
      semester: semesterLabel(selectedSubject.semester)
    }))
  }

  // Open add examination form
  const openAddForm = () => {
    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Add or update examination
  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!formData.subject) {
      setError('Please select a saved subject.')
      return
    }

    if (!formData.examType) {
      setError('Please select an examination type.')
      return
    }

    if (
      Number(formData.maxMarks) <= 0 ||
      Number(formData.duration) <= 0
    ) {
      setError('Duration and maximum marks must be greater than zero.')
      return
    }

    const duplicate = exams.some(
      (exam) =>
        exam.code.toLowerCase() === formData.code.trim().toLowerCase() &&
        exam._id !== editingId
    )

    if (duplicate) {
      setError('An examination with this code already exists.')
      return
    }

    const payload = {
      code: formData.code.trim().toUpperCase(),
      examType: formData.examType,
      subject: formData.subject,
      department: formData.department,
      semester: formData.semester,
      date: formData.date,
      time: formData.time,
      duration: Number(formData.duration),
      maxMarks: Number(formData.maxMarks),
      status: formData.status
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      if (editingId) {
        await apiRequest(`${API_URL}/examinations/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        })

        setSuccess('Examination updated successfully!')
      } else {
        await apiRequest(`${API_URL}/examinations`, {
          method: 'POST',
          body: JSON.stringify(payload)
        })

        setSuccess('Examination saved successfully!')
      }

      await fetchData()

      setShowForm(false)
      setEditingId(null)
      setFormData({ ...emptyForm })

    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Edit examination
  const handleEdit = (exam) => {
    setEditingId(exam._id)

    setFormData({
      code: exam.code || '',
      examType: exam.examType || 'Mid-1',
      subject: exam.subject || '',
      department: exam.department || '',
      semester: exam.semester || '',
      date: exam.date || '',
      time: exam.time || '',
      duration: String(exam.duration || 3),
      maxMarks: String(exam.maxMarks || 100),
      status: exam.status || 'Scheduled'
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Delete examination
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this examination?')) {
      return
    }

    try {
      setError('')
      setSuccess('')

      await apiRequest(`${API_URL}/examinations/${id}`, {
        method: 'DELETE'
      })

      setExams((previous) =>
        previous.filter((exam) => exam._id !== id)
      )

      if (viewExam?._id === id) {
        setViewExam(null)
      }

      setSuccess('Examination deleted successfully!')

    } catch (err) {
      setError(err.message)
    }
  }

  // Format date
  const formatDate = (date) => {
    if (!date) return '-'

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  // Format time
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

  // Find subject matching an existing examination when editing
  const selectedSubject = subjects.find(
    (subject) => subject.subjectName === formData.subject
  )

  return (
    <div className="examinations-page">

      {/* Page Header */}

      <header className="examinations-header">

        <div className="examinations-heading-left">

          <NavigationMenu
            currentPage="examinations"
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <div>
            <p className="examinations-breadcrumb">
              Dashboard / Examination Management
            </p>

            <h1>Examination Management</h1>

            <p className="examinations-subtitle">
              Create, schedule and manage academic examinations.
            </p>
          </div>

        </div>

        <button
          type="button"
          className="add-exam-btn"
          onClick={openAddForm}
        >
          <Plus size={19} />
          Add Examination
        </button>

      </header>

      {/* Messages */}

      {error && (
        <div style={{
          padding: '12px 16px',
          marginBottom: '16px',
          borderRadius: '8px',
          background: '#fee2e2',
          color: '#b91c1c'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          padding: '12px 16px',
          marginBottom: '16px',
          borderRadius: '8px',
          background: '#dcfce7',
          color: '#166534'
        }}>
          {success}
        </div>
      )}

      {/* Examination Summary */}

      <div className="exam-summary-grid">

        <div className="exam-summary-card">
          <div className="exam-summary-icon purple">
            <ClipboardList size={24} />
          </div>

          <div>
            <p>Total Examinations</p>
            <h2>{exams.length}</h2>
          </div>
        </div>

        <div className="exam-summary-card">
          <div className="exam-summary-icon blue">
            <CalendarDays size={24} />
          </div>

          <div>
            <p>Scheduled</p>
            <h2>
              {exams.filter((exam) => exam.status === 'Scheduled').length}
            </h2>
          </div>
        </div>

        <div className="exam-summary-card">
          <div className="exam-summary-icon orange">
            <Clock size={24} />
          </div>

          <div>
            <p>Upcoming</p>
            <h2>
              {
                exams.filter(
                  (exam) =>
                    exam.date >= new Date().toISOString().slice(0, 10) &&
                    exam.status === 'Scheduled'
                ).length
              }
            </h2>
          </div>
        </div>

      </div>

      {/* Examinations Table */}

      <section className="examinations-card">

        <div className="examinations-toolbar">

          <div className="exam-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search by exam code, exam type, subject or department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

        </div>

        <div className="examinations-table-wrapper">

          <table className="examinations-table">

            <thead>
              <tr>
                <th>EXAM CODE</th>
                <th>EXAM TYPE</th>
                <th>SUBJECT</th>
                <th>DEPARTMENT</th>
                <th>SEMESTER</th>
                <th>EXAM DATE</th>
                <th>TIME</th>
                <th>MAX MARKS</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="10" className="no-exams">
                    Loading examinations...
                  </td>
                </tr>
              ) : (
                filteredExams.map((exam) => (
                  <tr key={exam._id}>

                    <td className="exam-code-cell">
                      {exam.code}
                    </td>

                    <td>
                      <strong>{exam.examType || 'Not specified'}</strong>
                    </td>

                    <td>
                      <strong className="exam-subject-name">
                        {exam.subject}
                      </strong>
                    </td>

                    <td>{exam.department}</td>
                    <td>{exam.semester}</td>
                    <td>{formatDate(exam.date)}</td>
                    <td>{formatTime(exam.time)}</td>
                    <td>{exam.maxMarks}</td>

                    <td>
                      <span className="exam-status-badge">
                        {exam.status}
                      </span>
                    </td>

                    <td>
                      <div className="exam-actions">

                        <button
                          type="button"
                          title="View"
                          onClick={() => setViewExam(exam)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          title="Edit"
                          onClick={() => handleEdit(exam)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          title="Delete"
                          className="delete-action"
                          onClick={() => handleDelete(exam._id)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

              {!loading && filteredExams.length === 0 && (
                <tr>
                  <td colSpan="10" className="no-exams">
                    No examinations found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        <div className="examinations-table-footer">
          Showing {filteredExams.length} of {exams.length} examinations
        </div>

      </section>

      {/* Add/Edit Examination Modal */}

      {showForm && (
        <div className="exam-modal-overlay">

          <div className="exam-modal">

            <div className="exam-modal-heading">

              <div>
                <h2>
                  {editingId
                    ? 'Edit Examination'
                    : 'Schedule New Examination'}
                </h2>

                <p>Select examination details below.</p>
              </div>

              <button
                type="button"
                className="exam-modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              {/* Exam Code */}

              <label>Examination Code</label>

              <input
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="Example: CS301"
                required
              />

              {/* Exam Type */}

              <label>Examination Type</label>

              <select
                name="examType"
                value={formData.examType}
                onChange={handleChange}
                required
              >
                {EXAM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              {/* Saved Subject */}

              <label>Choose Subject</label>

              <select
                value={selectedSubject?._id || ''}
                onChange={handleSubjectChange}
                required
              >
                <option value="">
                  -- Select a saved subject --
                </option>

                {subjects.map((subject) => (
                  <option
                    key={subject._id}
                    value={subject._id}
                  >
                    {subject.subjectCode} - {subject.subjectName}
                  </option>
                ))}
              </select>

              {subjects.length === 0 && (
                <p style={{
                  color: '#b91c1c',
                  fontSize: '12px',
                  marginTop: '6px'
                }}>
                  No active subjects found. Add subjects in Subject Management first.
                </p>
              )}

              {/* Automatically selected Department */}

              <label>Department</label>

              <select
                name="department"
                value={formData.department}
                disabled
                required
              >
                <option value="">
                  Select a subject first
                </option>

                {formData.department && (
                  <option value={formData.department}>
                    {formData.department}
                  </option>
                )}
              </select>

              {/* Automatically selected Semester */}

              <label>Semester</label>

              <select
                name="semester"
                value={formData.semester}
                disabled
                required
              >
                <option value="">
                  Select a subject first
                </option>

                {formData.semester && (
                  <option value={formData.semester}>
                    {formData.semester}
                  </option>
                )}
              </select>

              {/* Date and Time */}

              <div className="exam-form-row">

                <div>
                  <label>Examination Date</label>

                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label>Start Time</label>

                  <input
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              {/* Duration and Maximum Marks */}

              <div className="exam-form-row">

                <div>
                  <label>Duration (Hours)</label>

                  <select
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    required
                  >
                    {DURATIONS.map((duration) => (
                      <option key={duration} value={duration}>
                        {duration} {duration === '1' ? 'Hour' : 'Hours'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Maximum Marks</label>

                  <select
                    name="maxMarks"
                    value={formData.maxMarks}
                    onChange={handleChange}
                    required
                  >
                    {MAX_MARKS_OPTIONS.map((marks) => (
                      <option key={marks} value={marks}>
                        {marks} Marks
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Examination Status */}

              <label>Examination Status</label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {/* Form Actions */}

              <div className="exam-modal-actions">

                <button
                  type="button"
                  className="exam-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-exam-btn"
                  disabled={saving || subjects.length === 0}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Examination'
                      : 'Save Examination'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* View Examination Details */}

      {viewExam && (
        <div className="exam-modal-overlay">

          <div className="exam-modal">

            <div className="exam-modal-heading">

              <div>
                <h2>Examination Details</h2>
                <p>Complete examination information.</p>
              </div>

              <button
                type="button"
                className="exam-modal-close"
                onClick={() => setViewExam(null)}
              >
                ×
              </button>

            </div>

            <div className="exam-details">
              <p><strong>Exam Code:</strong> {viewExam.code}</p>
              <p><strong>Exam Type:</strong> {viewExam.examType || 'Not specified'}</p>
              <p><strong>Subject:</strong> {viewExam.subject}</p>
              <p><strong>Department:</strong> {viewExam.department}</p>
              <p><strong>Semester:</strong> {viewExam.semester}</p>
              <p><strong>Date:</strong> {formatDate(viewExam.date)}</p>
              <p><strong>Time:</strong> {formatTime(viewExam.time)}</p>
              <p><strong>Duration:</strong> {viewExam.duration} hours</p>
              <p><strong>Maximum Marks:</strong> {viewExam.maxMarks}</p>
              <p><strong>Status:</strong> {viewExam.status}</p>
            </div>

            <div className="exam-modal-actions">

              <button
                type="button"
                className="exam-cancel-btn"
                onClick={() => setViewExam(null)}
              >
                Close
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  )
}

export default Examinations
