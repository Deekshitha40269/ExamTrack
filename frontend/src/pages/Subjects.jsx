
import { useEffect, useState } from 'react'
import {
  Search,
  Plus,
  BookOpen,
  Eye,
  Pencil,
  Trash2,
  Filter
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Subjects.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

function Subjects({ user, token, onNavigate, onLogout }) {
  const [subjects, setSubjects] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [selectedSubject, setSelectedSubject] = useState(null)

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    department: 'Computer Science',
    semester: '1',
    credits: '3',
    description: ''
  })

  // Convert semester number into display text
  const formatSemester = (semester) => {
    const number = Number(semester)

    const suffix =
      number === 1 ? 'st' :
      number === 2 ? 'nd' :
      number === 3 ? 'rd' : 'th'

    return `${number}${suffix} Semester`
  }

  // Load subjects from MongoDB
  const fetchSubjects = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/subjects`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load subjects')
      }

      setSubjects(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchSubjects()
    } else {
      setLoading(false)
      setError('Please log in to view subjects.')
    }
  }, [token])

  // Search subjects
  const filteredSubjects = subjects.filter((subject) =>
    `${subject.subjectCode} ${subject.subjectName} ${subject.department} ${subject.semester}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  // Handle form input
  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    })
  }

  // Reset form
  const resetForm = () => {
    setEditingId(null)

    setFormData({
      code: '',
      name: '',
      department: 'Computer Science',
      semester: '1',
      credits: '3',
      description: ''
    })

    setShowForm(false)
  }

  // Open add form
  const openAddForm = () => {
    setEditingId(null)

    setFormData({
      code: '',
      name: '',
      department: 'Computer Science',
      semester: '1',
      credits: '3',
      description: ''
    })

    setError('')
    setShowForm(true)
  }

  // Add or update subject
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')

      const payload = {
        subjectCode: formData.code.trim().toUpperCase(),
        subjectName: formData.name.trim(),
        department: formData.department,
        semester: Number(formData.semester),
        credits: Number(formData.credits),
        description: formData.description.trim()
      }

      const url = editingId
        ? `${API_URL}/subjects/${editingId}`
        : `${API_URL}/subjects`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save subject')
      }

      await fetchSubjects()
      resetForm()

      alert(
        editingId
          ? 'Subject updated successfully!'
          : 'Subject added successfully!'
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Open edit form
  const handleEdit = (subject) => {
    setEditingId(subject._id)

    setFormData({
      code: subject.subjectCode,
      name: subject.subjectName,
      department: subject.department,
      semester: String(subject.semester),
      credits: String(subject.credits),
      description: subject.description || ''
    })

    setError('')
    setShowForm(true)
  }

  // Deactivate subject
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to deactivate this subject?'
    )

    if (!confirmed) return

    try {
      setError('')

      const response = await fetch(
        `${API_URL}/subjects/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to deactivate subject')
      }

      await fetchSubjects()
      alert('Subject deactivated successfully!')
    } catch (err) {
      setError(err.message)
    }
  }

  // View subject details
  const handleView = (subject) => {
    setSelectedSubject(subject)
  }

  return (
    <div className="subjects-page">

      {/* Page Header */}
      <header className="subjects-header">

        <div className="subjects-heading-left">

          <NavigationMenu
            currentPage="subjects"
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <div>
            <p className="subjects-breadcrumb">
              Dashboard / Subject Management
            </p>

            <h1>Subject Management</h1>

            <p className="subjects-subtitle">
              Manage academic subjects, departments and credits.
            </p>
          </div>

        </div>

        <button
          className="add-subject-btn"
          onClick={openAddForm}
        >
          <Plus size={19} />
          Add Subject
        </button>

      </header>

      {/* Subject Summary */}
      <div className="subject-summary">

        <div className="subject-summary-icon">
          <BookOpen size={25} />
        </div>

        <div>
          <p>Total Subjects</p>
          <h2>{subjects.length}</h2>
        </div>

      </div>

      {/* Subjects Table */}
      <section className="subjects-card">

        <div className="subjects-toolbar">

          <div className="subject-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search by subject name, code or department..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            className="subject-filter-btn"
            onClick={() => setSearch('')}
          >
            <Filter size={17} />
            Clear Search
          </button>

        </div>

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            style={{
              color: '#dc2626',
              padding: '12px'
            }}
          >
            {error}
          </p>
        )}

        <div className="subjects-table-wrapper">

          <table className="subjects-table">

            <thead>
              <tr>
                <th>SUBJECT CODE</th>
                <th>SUBJECT NAME</th>
                <th>DEPARTMENT</th>
                <th>SEMESTER</th>
                <th>CREDITS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="6" className="no-subjects">
                    Loading subjects...
                  </td>
                </tr>
              ) : (
                filteredSubjects.map((subject) => (
                  <tr key={subject._id}>

                    <td className="subject-code-cell">
                      {subject.subjectCode}
                    </td>

                    <td>
                      <div className="subject-name-cell">

                        <div className="subject-avatar">
                          <BookOpen size={17} />
                        </div>

                        <strong>{subject.subjectName}</strong>

                      </div>
                    </td>

                    <td>{subject.department}</td>

                    <td>
                      {formatSemester(subject.semester)}
                    </td>

                    <td>{subject.credits}</td>

                    <td>
                      <div className="subject-actions">

                        <button
                          title="View"
                          onClick={() => handleView(subject)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => handleEdit(subject)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          title="Deactivate"
                          className="delete-action"
                          onClick={() => handleDelete(subject._id)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

              {!loading && filteredSubjects.length === 0 && (
                <tr>
                  <td colSpan="6" className="no-subjects">
                    No subjects found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

        <div className="subjects-table-footer">
          Showing {filteredSubjects.length} of {subjects.length} subjects
        </div>

      </section>

      {/* Add/Edit Subject Modal */}
      {showForm && (
        <div className="subject-modal-overlay">

          <div className="subject-modal">

            <div className="subject-modal-heading">

              <div>
                <h2>
                  {editingId ? 'Edit Subject' : 'Add New Subject'}
                </h2>

                <p>Enter the subject information below.</p>
              </div>

              <button
                className="subject-modal-close"
                onClick={resetForm}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <label>Subject Code</label>

              <input
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="Example: CS301"
                required
              />

              <label>Subject Name</label>

              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter subject name"
                required
              />

              <label>Department</label>

              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              >
                <option>Computer Science</option>
                <option>Information Technology</option>
                <option>Electronics</option>
                <option>Mechanical</option>
                <option>Civil</option>
              </select>

              <label>Semester</label>

              <select
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                required
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {formatSemester(i + 1)}
                  </option>
                ))}
              </select>

              <label>Credits</label>

              <input
                name="credits"
                type="number"
                min="1"
                max="10"
                value={formData.credits}
                onChange={handleChange}
                required
              />

              <label>Description</label>

              <input
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Optional subject description"
              />

              <div className="subject-modal-actions">

                <button
                  type="button"
                  className="subject-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-subject-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Subject'
                      : 'Save Subject'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* View Subject Details */}
      {selectedSubject && (
        <div className="subject-modal-overlay">

          <div className="subject-modal">

            <div className="subject-modal-heading">

              <div>
                <h2>Subject Details</h2>
                <p>Academic subject information.</p>
              </div>

              <button
                className="subject-modal-close"
                onClick={() => setSelectedSubject(null)}
              >
                ×
              </button>

            </div>

            <p>
              <strong>Code:</strong> {selectedSubject.subjectCode}
            </p>

            <p>
              <strong>Name:</strong> {selectedSubject.subjectName}
            </p>

            <p>
              <strong>Department:</strong> {selectedSubject.department}
            </p>

            <p>
              <strong>Semester:</strong>{' '}
              {formatSemester(selectedSubject.semester)}
            </p>

            <p>
              <strong>Credits:</strong> {selectedSubject.credits}
            </p>

            <p>
              <strong>Description:</strong>{' '}
              {selectedSubject.description || 'Not provided'}
            </p>

            <div className="subject-modal-actions">

              <button
                className="subject-cancel-btn"
                onClick={() => setSelectedSubject(null)}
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

export default Subjects
