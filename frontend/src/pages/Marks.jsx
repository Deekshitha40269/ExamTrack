
import { useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  Award,
  BookOpen,
  Users,
  TrendingUp
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Marks.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'
const EXAM_OPTIONS = ['Mid-1', 'Mid-2', 'Sem']

// Highlight matching search text
function HighlightText({ text, search }) {
  const query = search.trim()

  if (!query) return text

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = String(text ?? '').split(
    new RegExp(`(${escaped})`, 'gi')
  )

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark className="marks-search-highlight" key={index}>
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  )
}

function Marks({ onNavigate, onLogout, token }) {
  const [marks, setMarks] = useState([])
  const [students, setStudents] = useState([])
  const [subjects, setSubjects] = useState([])

  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewMark, setViewMark] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const emptyForm = {
    studentId: '',
    studentName: '',
    rollNumber: '',
    subject: '',
    exam: '',
    maxMarks: '',
    marksObtained: ''
  }

  const [formData, setFormData] = useState(emptyForm)

  // Common API request function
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

  // Load marks, students and subjects
  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [marksData, studentsData, subjectsData] = await Promise.all([
        apiRequest(`${API_URL}/marks`),
        apiRequest(`${API_URL}/students`),
        apiRequest(`${API_URL}/subjects`)
      ])

      setMarks(Array.isArray(marksData) ? marksData : [])
      setStudents(Array.isArray(studentsData) ? studentsData : [])
      setSubjects(Array.isArray(subjectsData) ? subjectsData : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchData()
    } else {
      setLoading(false)
      setError('Please log in to continue.')
    }
  }, [token])

  // Search records and sort by roll number
  const filteredMarks = [...marks]
    .filter((item) => {
      const query = searchTerm.trim().toLowerCase()

      const searchableText = [
        item.studentName,
        item.rollNumber,
        item.subject,
        item.exam
      ].join(' ').toLowerCase()

      return searchableText.includes(query)
    })
    .sort((a, b) => {
      const query = searchTerm.trim().toLowerCase()

      if (query) {
        const aStartsWith = [
          a.studentName,
          a.rollNumber,
          a.subject,
          a.exam
        ].some((value) =>
          String(value).toLowerCase().startsWith(query)
        )

        const bStartsWith = [
          b.studentName,
          b.rollNumber,
          b.subject,
          b.exam
        ].some((value) =>
          String(value).toLowerCase().startsWith(query)
        )

        if (aStartsWith !== bStartsWith) {
          return Number(bStartsWith) - Number(aStartsWith)
        }
      }

      return String(a.rollNumber).localeCompare(
        String(b.rollNumber),
        undefined,
        { numeric: true, sensitivity: 'base' }
      )
    })

  // Dashboard statistics
  const totalMarks = marks.reduce(
    (total, item) => total + Number(item.marksObtained),
    0
  )

  const average = marks.length
    ? (
        marks.reduce(
          (total, item) =>
            total + (item.marksObtained / item.maxMarks) * 100,
          0
        ) / marks.length
      ).toFixed(1)
    : 0

  // Open Add Marks form
  const openAddForm = () => {
    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Open Edit Marks form
  const openEditForm = (item) => {
    const matchingStudent = students.find(
      (student) => student.studentId === item.rollNumber
    )

    setEditingId(item._id)

    setFormData({
      studentId: matchingStudent?._id || '',
      studentName: item.studentName,
      rollNumber: item.rollNumber,
      subject: item.subject,
      exam: item.exam,
      maxMarks: String(item.maxMarks),
      marksObtained: String(item.marksObtained)
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Select student and fill name and roll number
  const handleStudentChange = (event) => {
    const selectedStudent = students.find(
      (student) => student._id === event.target.value
    )

    setFormData((previous) => ({
      ...previous,
      studentId: selectedStudent?._id || '',
      studentName: selectedStudent?.fullName || '',
      rollNumber: selectedStudent?.studentId || ''
    }))
  }

  // Handle other form fields
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  // Save or update marks
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const maxMarks = Number(formData.maxMarks)
      const marksObtained = Number(formData.marksObtained)

      if (!formData.studentName || !formData.rollNumber) {
        throw new Error('Please select a student.')
      }

      if (!formData.subject || !formData.exam) {
        throw new Error('Please select a subject and examination.')
      }

      if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
        throw new Error('Maximum marks must be greater than zero.')
      }

      if (
        !Number.isFinite(marksObtained) ||
        marksObtained < 0 ||
        marksObtained > maxMarks
      ) {
        throw new Error(
          'Marks obtained must be between 0 and maximum marks.'
        )
      }

      const payload = {
        studentName: formData.studentName,
        rollNumber: formData.rollNumber,
        subject: formData.subject,
        exam: formData.exam,
        maxMarks,
        marksObtained
      }

      const url = editingId
        ? `${API_URL}/marks/${editingId}`
        : `${API_URL}/marks`

      await apiRequest(url, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      })

      await fetchData()

      setShowForm(false)
      setEditingId(null)
      setFormData({ ...emptyForm })

      setSuccess(
        editingId
          ? 'Marks updated successfully!'
          : 'Marks saved successfully!'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Delete marks
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this marks record?')) {
      return
    }

    try {
      setError('')
      setSuccess('')

      await apiRequest(`${API_URL}/marks/${id}`, {
        method: 'DELETE'
      })

      await fetchData()
      setSuccess('Marks deleted successfully!')
    } catch (err) {
      setError(err.message)
    }
  }

  // Close form
  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
  }

  // Percentage calculation
  const getPercentage = (item) =>
    ((item.marksObtained / item.maxMarks) * 100).toFixed(1)

  // Grade calculation
  const getGrade = (percentage) => {
    if (percentage >= 90) return 'A+'
    if (percentage >= 80) return 'A'
    if (percentage >= 70) return 'B'
    if (percentage >= 60) return 'C'
    if (percentage >= 50) return 'D'
    return 'F'
  }

  return (
    <div className="marks-page">

      {/* Page Header */}
      <div className="marks-header">

        <div className="marks-heading-left">

          <NavigationMenu
            currentPage="marks"
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <div>
            <p className="marks-eyebrow">
              ACADEMIC MANAGEMENT
            </p>

            <h1>Marks Management</h1>

            <p className="marks-subtitle">
              Record, update and track student examination marks.
            </p>
          </div>

        </div>

        <button
          className="marks-add-btn"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Marks
        </button>

      </div>

      {/* Messages */}
      {error && (
        <p style={{ color: '#dc2626', padding: '12px' }} role="alert">
          {error}
        </p>
      )}

      {success && (
        <p style={{ color: '#15803d', padding: '12px' }}>
          {success}
        </p>
      )}

      {/* Statistics */}
      <div className="marks-stats">

        <div className="marks-stat-card">
          <div className="marks-stat-icon purple">
            <Users />
          </div>

          <div>
            <p>Total Records</p>
            <h2>{marks.length}</h2>
          </div>
        </div>

        <div className="marks-stat-card">
          <div className="marks-stat-icon blue">
            <Award />
          </div>

          <div>
            <p>Total Marks Obtained</p>
            <h2>{totalMarks}</h2>
          </div>
        </div>

        <div className="marks-stat-card">
          <div className="marks-stat-icon green">
            <TrendingUp />
          </div>

          <div>
            <p>Average Percentage</p>
            <h2>{average}%</h2>
          </div>
        </div>

        <div className="marks-stat-card">
          <div className="marks-stat-icon orange">
            <BookOpen />
          </div>

          <div>
            <p>Subjects Recorded</p>
            <h2>
              {new Set(marks.map((item) => item.subject)).size}
            </h2>
          </div>
        </div>

      </div>

      {/* Marks Table */}
      <div className="marks-content">

        <div className="marks-table-header">

          <div>
            <h2>Student Marks</h2>
            <p>Manage examination performance records.</p>
          </div>

          <div className="marks-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search student, subject or exam..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            {searchTerm && (
              <button
                type="button"
                title="Clear search"
                onClick={() => setSearchTerm('')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            )}

          </div>

        </div>

        <div className="marks-table-wrapper">

          <table className="marks-table">

            <thead>
              <tr>
                <th>STUDENT</th>
                <th>SUBJECT</th>
                <th>EXAMINATION</th>
                <th>MARKS</th>
                <th>PERCENTAGE</th>
                <th>GRADE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="marks-empty">
                    Loading marks...
                  </td>
                </tr>
              ) : (
                filteredMarks.map((item) => {
                  const percentage = Number(getPercentage(item))
                  const grade = getGrade(percentage)

                  return (
                    <tr key={item._id}>

                      <td>
                        <strong>
                          <HighlightText
                            text={item.studentName}
                            search={searchTerm}
                          />
                        </strong>

                        <span className="marks-roll">
                          <HighlightText
                            text={item.rollNumber}
                            search={searchTerm}
                          />
                        </span>
                      </td>

                      <td>
                        <HighlightText
                          text={item.subject}
                          search={searchTerm}
                        />
                      </td>

                      <td>
                        <HighlightText
                          text={item.exam}
                          search={searchTerm}
                        />
                      </td>

                      <td>
                        <strong>{item.marksObtained}</strong>
                        {' / '}
                        {item.maxMarks}
                      </td>

                      <td>{percentage}%</td>

                      <td>
                        <span className={`grade-badge grade-${grade}`}>
                          {grade}
                        </span>
                      </td>

                      <td>
                        <div className="marks-actions">

                          <button
                            title="View"
                            onClick={() => setViewMark(item)}
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            title="Edit"
                            onClick={() => openEditForm(item)}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            title="Delete"
                            className="delete-action"
                            onClick={() => handleDelete(item._id)}
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  )
                })
              )}

              {!loading && filteredMarks.length === 0 && (
                <tr>
                  <td colSpan="7" className="marks-empty">
                    No matching marks records found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        {!loading && searchTerm.trim() && (
          <p style={{
            padding: '12px 20px',
            color: '#77718c',
            fontSize: '13px'
          }}>
            Found {filteredMarks.length} matching record(s).
          </p>
        )}

      </div>

      {/* Add / Edit Marks Modal */}
      {showForm && (
        <div className="marks-modal-overlay">

          <div className="marks-modal">

            <div className="marks-modal-header">

              <div>
                <h2>
                  {editingId ? 'Edit Marks' : 'Add Marks'}
                </h2>

                <p>
                  Select student, subject and examination details.
                </p>
              </div>

              <button type="button" onClick={closeForm}>
                <X />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <label>Student</label>

              <select
                value={formData.studentId}
                onChange={handleStudentChange}
                required
              >
                <option value="">Select a student</option>

                {students.map((student) => (
                  <option key={student._id} value={student._id}>
                    {student.fullName} - {student.studentId}
                  </option>
                ))}

                {formData.studentId &&
                  !students.some(
                    (student) => student._id === formData.studentId
                  ) && (
                    <option value={formData.studentId}>
                      {formData.studentName} - {formData.rollNumber}
                    </option>
                  )}

              </select>

              <label>Subject</label>

              <select
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
              >
                <option value="">Select a subject</option>

                {subjects.map((subject) => (
                  <option
                    key={subject._id}
                    value={subject.subjectName}
                  >
                    {subject.subjectName} ({subject.subjectCode})
                  </option>
                ))}

              </select>

              <label>Examination</label>

              <select
                name="exam"
                value={formData.exam}
                onChange={handleChange}
                required
              >
                <option value="">Select examination</option>

                {EXAM_OPTIONS.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}

              </select>

              <div className="marks-form-row">

                <div>
                  <label>Maximum Marks</label>

                  <input
                    type="number"
                    name="maxMarks"
                    min="1"
                    value={formData.maxMarks}
                    onChange={handleChange}
                    placeholder="e.g. 100"
                    required
                  />
                </div>

                <div>
                  <label>Marks Obtained</label>

                  <input
                    type="number"
                    name="marksObtained"
                    min="0"
                    value={formData.marksObtained}
                    onChange={handleChange}
                    placeholder="e.g. 85"
                    required
                  />
                </div>

              </div>

              {students.length === 0 && (
                <p style={{ color: '#dc2626', marginTop: '10px' }}>
                  No students found. Add students in Student Management first.
                </p>
              )}

              {subjects.length === 0 && (
                <p style={{ color: '#dc2626', marginTop: '10px' }}>
                  No subjects found. Add subjects in Subject Management first.
                </p>
              )}

              {error && (
                <p style={{ color: '#dc2626', marginTop: '10px' }}>
                  {error}
                </p>
              )}

              <div className="marks-modal-actions">

                <button
                  type="button"
                  className="marks-cancel-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="marks-save-btn"
                  disabled={
                    saving ||
                    students.length === 0 ||
                    subjects.length === 0
                  }
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Marks'
                      : 'Save Marks'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* View Marks Details Modal */}
      {viewMark && (
        <div className="marks-modal-overlay">

          <div className="marks-modal marks-view-modal">

            <div className="marks-modal-header">

              <div>
                <h2>Marks Details</h2>
                <p>Examination performance information.</p>
              </div>

              <button onClick={() => setViewMark(null)}>
                <X />
              </button>

            </div>

            <div className="marks-detail-list">

              <p>
                <strong>Student:</strong> {viewMark.studentName}
              </p>

              <p>
                <strong>Roll Number:</strong> {viewMark.rollNumber}
              </p>

              <p>
                <strong>Subject:</strong> {viewMark.subject}
              </p>

              <p>
                <strong>Examination:</strong> {viewMark.exam}
              </p>

              <p>
                <strong>Marks:</strong> {viewMark.marksObtained} / {viewMark.maxMarks}
              </p>

              <p>
                <strong>Percentage:</strong> {getPercentage(viewMark)}%
              </p>

              <p>
                <strong>Grade:</strong>{' '}
                {getGrade(Number(getPercentage(viewMark)))}
              </p>

            </div>

            <button
              className="marks-save-btn marks-close-btn"
              onClick={() => setViewMark(null)}
            >
              Close
            </button>

          </div>

        </div>
      )}

    </div>
  )
}

export default Marks
