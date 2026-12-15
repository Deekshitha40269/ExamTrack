
import { useState, useEffect } from 'react'
import {
  Search,
  Eye,
  X,
  Award,
  Users,
  TrendingUp,
  CheckCircle2,
  XCircle
} from 'lucide-react'

import NavigationMenu from './NavigationMenu'
import './Results.css'

function Results({ token, onNavigate, onLogout }) {
  const [results, setResults] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedResult, setSelectedResult] = useState(null)
  const [selectedExam, setSelectedExam] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchResults = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          'https://examtrack-backend.onrender.com/api/marks',
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load results.')
        }

        setResults(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || 'Unable to connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      fetchResults()
    } else {
      setLoading(false)
      setError('Please log in to view results.')
    }
  }, [token])

  const getPercentage = (item) => {
    if (!item.maxMarks) return 0
    return (item.marksObtained / item.maxMarks) * 100
  }

  const getGrade = (percentage) => {
    if (percentage >= 90) return 'A+'
    if (percentage >= 80) return 'A'
    if (percentage >= 70) return 'B'
    if (percentage >= 60) return 'C'
    if (percentage >= 50) return 'D'
    return 'F'
  }

  const isPassed = (item) => getPercentage(item) >= 40

  const examinations = [
    'All',
    ...new Set(results.map((item) => item.exam))
  ]

  const filteredResults = results.filter((item) => {
    const searchText =
      `${item.studentName} ${item.rollNumber} ${item.subject} ${item.exam}`

    const matchesSearch = searchText
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

    const matchesExam =
      selectedExam === 'All' || item.exam === selectedExam

    return matchesSearch && matchesExam
  })

  const averagePercentage = results.length
    ? (
        results.reduce(
          (total, item) => total + getPercentage(item),
          0
        ) / results.length
      ).toFixed(1)
    : '0.0'

  const passedCount = results.filter(isPassed).length
  const failedCount = results.length - passedCount

  return (
    <div className="results-page">

      <div className="results-header">
        <div className="results-heading-left">

          <NavigationMenu
            currentPage="results"
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <div>
            <p className="results-eyebrow">ACADEMIC MANAGEMENT</p>
            <h1>Results Management</h1>
            <p className="results-subtitle">
              View student examination results and academic performance.
            </p>
          </div>

        </div>
      </div>

      <div className="results-stats">

        <div className="results-stat-card">
          <div className="results-stat-icon purple">
            <Users size={22} />
          </div>
          <div>
            <p>Total Results</p>
            <h2>{results.length}</h2>
          </div>
        </div>

        <div className="results-stat-card">
          <div className="results-stat-icon green">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p>Passed</p>
            <h2>{passedCount}</h2>
          </div>
        </div>

        <div className="results-stat-card">
          <div className="results-stat-icon red">
            <XCircle size={22} />
          </div>
          <div>
            <p>Failed</p>
            <h2>{failedCount}</h2>
          </div>
        </div>

        <div className="results-stat-card">
          <div className="results-stat-icon blue">
            <TrendingUp size={22} />
          </div>
          <div>
            <p>Average Percentage</p>
            <h2>{averagePercentage}%</h2>
          </div>
        </div>

      </div>

      <div className="results-content">

        <div className="results-table-header">
          <div>
            <h2>Examination Results</h2>
            <p>Student marks, grades and pass/fail status.</p>
          </div>

          <div className="results-filters">

            <div className="results-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search student or subject..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <select
              value={selectedExam}
              onChange={(event) => setSelectedExam(event.target.value)}
            >
              {examinations.map((exam) => (
                <option key={exam} value={exam}>
                  {exam === 'All' ? 'All Examinations' : exam}
                </option>
              ))}
            </select>

          </div>
        </div>

        <div className="results-table-wrapper">

          <table className="results-table">
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>EXAMINATION</th>
                <th>SUBJECT</th>
                <th>MARKS</th>
                <th>PERCENTAGE</th>
                <th>GRADE</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading && (
                <tr>
                  <td colSpan="8" className="results-empty">
                    Loading examination results...
                  </td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan="8" className="results-empty">
                    {error}
                  </td>
                </tr>
              )}

              {!loading && !error && filteredResults.map((item) => {
                const percentage = getPercentage(item)
                const grade = getGrade(percentage)
                const passed = isPassed(item)

                return (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.studentName}</strong>
                      <span className="results-roll">
                        {item.rollNumber}
                      </span>
                    </td>

                    <td>{item.exam}</td>
                    <td>{item.subject}</td>

                    <td>
                      <strong>{item.marksObtained}</strong>
                      {' / '}
                      {item.maxMarks}
                    </td>

                    <td>{percentage.toFixed(1)}%</td>

                    <td>
                      <span
                        className={`results-grade grade-${grade.replace('+', 'plus')}`}
                      >
                        {grade}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`results-status ${passed ? 'passed' : 'failed'}`}
                      >
                        {passed ? 'Passed' : 'Failed'}
                      </span>
                    </td>

                    <td>
                      <button
                        className="results-view-btn"
                        title="View result"
                        onClick={() => setSelectedResult(item)}
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                )
              })}

              {!loading && !error && filteredResults.length === 0 && (
                <tr>
                  <td colSpan="8" className="results-empty">
                    No examination results found.
                  </td>
                </tr>
              )}

            </tbody>
          </table>

        </div>
      </div>

      {selectedResult && (
        <div className="results-modal-overlay">

          <div className="results-modal">

            <div className="results-modal-header">
              <div>
                <h2>Result Details</h2>
                <p>Student examination performance.</p>
              </div>

              <button onClick={() => setSelectedResult(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="result-award-icon">
              <Award size={30} />
            </div>

            <h3 className="result-student-name">
              {selectedResult.studentName}
            </h3>

            <p className="result-student-roll">
              {selectedResult.rollNumber}
            </p>

            <div className="result-detail-list">

              <p>
                <strong>Examination:</strong>
                <span>{selectedResult.exam}</span>
              </p>

              <p>
                <strong>Subject:</strong>
                <span>{selectedResult.subject}</span>
              </p>

              <p>
                <strong>Marks Obtained:</strong>
                <span>
                  {selectedResult.marksObtained} / {selectedResult.maxMarks}
                </span>
              </p>

              <p>
                <strong>Percentage:</strong>
                <span>{getPercentage(selectedResult).toFixed(1)}%</span>
              </p>

              <p>
                <strong>Grade:</strong>
                <span>
                  {getGrade(getPercentage(selectedResult))}
                </span>
              </p>

              <p>
                <strong>Result:</strong>
                <span
                  className={
                    isPassed(selectedResult) ? 'passed-text' : 'failed-text'
                  }
                >
                  {isPassed(selectedResult) ? 'Passed' : 'Failed'}
                </span>
              </p>

            </div>

            <button
              className="results-close-btn"
              onClick={() => setSelectedResult(null)}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  )
}

export default Results
