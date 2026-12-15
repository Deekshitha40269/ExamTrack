
import { useEffect, useState } from 'react'
import {
  Search,
  Plus,
  Users,
  Eye,
  Pencil,
  Trash2,
  Filter
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Students.css'

const API_URL = 'https://examtrack-backend.onrender.com/api/students'

const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Electrical',
  'Mechanical',
  'Civil',
  'AIDS (Artificial Intelligence and Data Science)'
]

function Students({ onNavigate, onLogout, token }) {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewingStudent, setViewingStudent] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const emptyForm = {
    studentId: '',
    fullName: '',
    email: '',
    department: 'Computer Science',
    year: '1',
    semester: '1',
    phone: ''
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
      throw new Error(data.message || 'Request failed.')
    }

    return data
  }

  // Load students from MongoDB
  const loadStudents = async () => {
    if (!token) {
      setError('Please log in again to view students.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data = await apiRequest(API_URL)
      setStudents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents()
  }, [token])

  // Search and sort students by roll number
  const filteredStudents = students
    .filter((student) =>
      `${student.studentId} ${student.fullName} ${student.email} ${student.department}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
    .sort((a, b) =>
      String(a.studentId).localeCompare(
        String(b.studentId),
        undefined,
        { numeric: true, sensitivity: 'base' }
      )
    )

  // Handle form input
  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }))
  }

  // Open add form
  const openAddForm = () => {
    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Add or update student in MongoDB
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const studentData = {
        studentId: formData.studentId.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        department: formData.department,
        year: Number(formData.year),
        semester: Number(formData.semester),
        phone: formData.phone.trim()
      }

      if (editingId) {
        await apiRequest(`${API_URL}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(studentData)
        })

        setSuccess('Student updated successfully!')
      } else {
        await apiRequest(API_URL, {
          method: 'POST',
          body: JSON.stringify(studentData)
        })

        setSuccess('Student added successfully!')
      }

      setShowForm(false)
      setEditingId(null)
      setFormData({ ...emptyForm })

      await loadStudents()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Edit student
  const handleEdit = (student) => {
    setEditingId(student._id)

    setFormData({
      studentId: student.studentId,
      fullName: student.fullName,
      email: student.email,
      department: student.department,
      year: String(student.year),
      semester: String(student.semester),
      phone: student.phone || ''
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // Delete student from MongoDB
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) {
      return
    }

    try {
      setError('')
      setSuccess('')

      const data = await apiRequest(`${API_URL}/${id}`, {
        method: 'DELETE'
      })

      setSuccess(data.message || 'Student deleted successfully!')
      await loadStudents()
    } catch (err) {
      setError(err.message)
    }
  }

  // View student
  const handleView = (student) => {
    setViewingStudent(student)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
  }

  return (
    <div className="students-page">

      {/* Page Header */}
      <header className="students-header">
        <div className="students-heading-left">

          <NavigationMenu
            currentPage="students"
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <div>
            <p className="students-breadcrumb">
              Dashboard / Student Management
            </p>

            <h1>Student Management</h1>

            <p className="students-subtitle">
              Manage and maintain student information.
            </p>
          </div>

        </div>

        <button
          className="add-student-btn"
          onClick={openAddForm}
        >
          <Plus size={19} />
          Add Student
        </button>
      </header>

      {/* Messages */}
      {error && (
        <p className="student-message student-error">
          {error}
        </p>
      )}

      {success && (
        <p className="student-message student-success">
          {success}
        </p>
      )}

      {/* Student Summary */}
      <div className="student-summary">
        <div className="student-summary-icon">
          <Users size={25} />
        </div>

        <div>
          <p>Total Students</p>
          <h2>{students.length}</h2>
        </div>
      </div>

      {/* Students Table */}
      <section className="students-card">

        <div className="students-toolbar">

          <div className="student-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search by name, ID, email or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="filter-btn"
            onClick={() => setSearch('')}
          >
            <Filter size={17} />
            Clear Search
          </button>

        </div>

        <div className="students-table-wrapper">

          <table className="students-table">

            <thead>
              <tr>
                <th>STUDENT ID</th>
                <th>STUDENT NAME</th>
                <th>EMAIL ADDRESS</th>
                <th>DEPARTMENT</th>
                <th>YEAR / SEMESTER</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="6" className="no-students">
                    Loading students...
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student._id}>

                    <td className="student-id">
                      {student.studentId}
                    </td>

                    <td>
                      <div className="student-name-cell">
                        <div className="student-avatar">
                          {student.fullName?.charAt(0) || '?'}
                        </div>

                        <strong>{student.fullName}</strong>
                      </div>
                    </td>

                    <td>{student.email}</td>

                    <td>{student.department}</td>

                    <td>
                      {student.year}{' '}
                      {student.year === 1 ? 'st' :
                       student.year === 2 ? 'nd' :
                       student.year === 3 ? 'rd' : 'th'}
                      {' Year / Semester '}
                      {student.semester}
                    </td>

                    <td>
                      <div className="student-actions">

                        <button
                          title="View"
                          onClick={() => handleView(student)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => handleEdit(student)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Delete"
                          className="delete-action"
                          onClick={() => handleDelete(student._id)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

              {!loading && filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="6" className="no-students">
                    No students found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        <div className="students-table-footer">
          Showing {filteredStudents.length} of {students.length} students
        </div>

      </section>

      {/* Add/Edit Student Modal */}
      {showForm && (
        <div className="student-modal-overlay">

          <div className="student-modal">

            <div className="modal-heading">

              <div>
                <h2>
                  {editingId ? 'Edit Student' : 'Add New Student'}
                </h2>

                <p>Enter the student's information below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeForm}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <label>Student ID</label>

              <input
                name="studentId"
                value={formData.studentId}
                onChange={handleChange}
                placeholder="Enter student ID"
                required
                disabled={!!editingId}
              />

              <label>Full Name</label>

              <input
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />

              <label>Email Address</label>

              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter email address"
                required
              />

              <label>Department</label>

              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              >
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>

              <label>Academic Year</label>

              <select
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

              <label>Semester</label>

              <select
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                required
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => (
                  <option key={semester} value={semester}>
                    Semester {semester}
                  </option>
                ))}
              </select>

              <label>Phone Number (Optional)</label>

              <input
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
              />

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-student-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Student'
                      : 'Save Student'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* View Student Details */}
      {viewingStudent && (
        <div className="student-modal-overlay">

          <div className="student-modal">

            <div className="modal-heading">

              <div>
                <h2>Student Details</h2>
                <p>Student information.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setViewingStudent(null)}
              >
                ×
              </button>

            </div>

            <p><strong>Student ID:</strong> {viewingStudent.studentId}</p>
            <p><strong>Name:</strong> {viewingStudent.fullName}</p>
            <p><strong>Email:</strong> {viewingStudent.email}</p>
            <p><strong>Department:</strong> {viewingStudent.department}</p>
            <p><strong>Academic Year:</strong> {viewingStudent.year}</p>
            <p><strong>Semester:</strong> {viewingStudent.semester}</p>
            <p><strong>Phone:</strong> {viewingStudent.phone || 'Not provided'}</p>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setViewingStudent(null)}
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

export default Students
