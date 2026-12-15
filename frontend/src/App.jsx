
import { useState } from 'react'
import {
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Users,
  ClipboardList,
  BarChart3
} from 'lucide-react'

import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import Subjects from './pages/Subjects'
import Examinations from './pages/Examinations'
import Marks from './pages/Marks'
import Results from './pages/Results'
import Attendance from './pages/Attendance'
import Timetable from './pages/Timetable'
import Reports from './pages/Reports'

import './App.css'

const API_URL = 'https://examtrack-backend.onrender.com/api'

function App() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [isSignup, setIsSignup] = useState(false)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [user, setUser] = useState(null)
  const [token, setToken] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Login
  const handleLogin = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.')
      }

      setToken(data.token)
      setUser(data.user)
      setIsLoggedIn(true)
      setCurrentPage('dashboard')
      setPassword('')

    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  // Create account
  const handleSignup = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/create-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: email.trim().toUpperCase(),
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Account creation failed.')
      }

      setSuccess('Account created successfully! Please log in.')

      setIsSignup(false)
      setFullName('')
      setEmail(email.trim().toLowerCase())
      setPassword('')
      setConfirmPassword('')

    } catch (err) {
      setError(err.message || 'Unable to create your account.')
    } finally {
      setLoading(false)
    }
  }

  // Logout
  const handleLogout = () => {
    setIsLoggedIn(false)
    setCurrentPage('dashboard')

    setFullName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')

    setUser(null)
    setToken('')

    setError('')
    setSuccess('')
    setIsSignup(false)
  }

  // Common navigation props for all modules
  const navigationProps = {
    user,
    token,
    onNavigate: setCurrentPage,
    onLogout: handleLogout
  }

  // Application pages
  if (isLoggedIn && user) {
    switch (currentPage) {

      case 'dashboard':
        return (
          <Dashboard
            {...navigationProps}
          />
        )

      case 'students':
        return <Students {...navigationProps} />

      case 'subjects':
        return <Subjects {...navigationProps} />

      case 'examinations':
        return <Examinations {...navigationProps} />

      case 'marks':
        return <Marks {...navigationProps} />

      case 'results':
        return <Results {...navigationProps} />

      case 'attendance':
        return <Attendance {...navigationProps} />

      case 'timetable':
        return <Timetable {...navigationProps} />

      case 'reports':
        return <Reports {...navigationProps} />

      default:
        return (
          <Dashboard
            {...navigationProps}
          />
        )
    }
  }

  // Login and signup screens
  return (
    <div className="login-page">

      <div className="login-left">

        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={28} />
          </div>

          <span>ExamTrack</span>
        </div>

        <div className="login-left-content">

          <div className="login-label">
            SMART EXAMINATION MANAGEMENT
          </div>

          <h1>
            Manage Exams.
            <br />
            Track Results.
            <br />
            <span>Achieve More.</span>
          </h1>

          <p>
            A smarter way to manage examinations, student records,
            academic performance and results — all in one place.
          </p>

          <div className="login-features">

            <div>
              <ShieldCheck size={19} />
              <span>Simple Account Access</span>
            </div>

            <div>
              <BookOpen size={19} />
              <span>Easy Examination Management</span>
            </div>

            <div>
              <BarChart3 size={19} />
              <span>Performance Tracking</span>
            </div>

          </div>
        </div>

        <div className="login-footer">
          © 2026 ExamTrack. All rights reserved.
        </div>

      </div>

      <div className="login-right">

        <div className="login-card">

          <div className="mobile-brand">
            <GraduationCap size={25} />
            <span>ExamTrack</span>
          </div>

          <div className="welcome-icon">
            <Users size={25} />
          </div>

          <h2>
            {isSignup ? 'Create Your Account' : 'Welcome Back!'}
          </h2>

          <p className="login-description">
            {isSignup
              ? 'Join ExamTrack and manage your academic activities.'
              : 'Sign in to access your ExamTrack account.'}
          </p>

          <form onSubmit={isSignup ? handleSignup : handleLogin}>

            {isSignup && (
              <>
                <label htmlFor="fullName">Full Name</label>

                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </>
            )}

            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />

            <label htmlFor="password">Password</label>

            <div className="password-field">

              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  isSignup
                    ? 'Create a password'
                    : 'Enter your password'
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={
                  isSignup ? 'new-password' : 'current-password'
                }
                minLength={isSignup ? 8 : undefined}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? 'Hide password' : 'Show password'
                }
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }
              </button>

            </div>

            {isSignup && (
              <>
                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <div className="password-field">

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                  >
                    {showConfirmPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }
                  </button>

                </div>
              </>
            )}

            {error && (
              <p role="alert" style={{ color: '#dc2626' }}>
                {error}
              </p>
            )}

            {success && (
              <p role="status" style={{ color: '#16a34a' }}>
                {success}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : isSignup
                  ? 'Create Account'
                  : 'Sign In'}
            </button>

          </form>

          <div style={{ textAlign: 'center', marginTop: '20px' }}>

            <span>
              {isSignup
                ? 'Already have an account? '
                : "Don't have an account? "}
            </span>

            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup)
                setError('')
                setSuccess('')
                setPassword('')
                setConfirmPassword('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#6d4aff',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {isSignup ? 'Sign In' : 'Create Account'}
            </button>

          </div>

          <div className="login-bottom">
            <ClipboardList size={16} />
            <span>Examination Management System</span>
          </div>

        </div>
      </div>

    </div>
  )
}

export default App
