import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PasswordField from '../components/PasswordField'

const ROLES = [
  { value: 'farmer', label: 'Farmer' },
  { value: 'buyer', label: 'Buyer' },
]

export default function Register() {
  const navigate = useNavigate()
  const { register, isAuthenticated } = useAuth()
  const [form, setForm] = useState({
    email: '',
    phone: '',
    password: '',
    password_confirm: '',
    first_name: '',
    last_name: '',
    role: 'farmer',
    display_name: '',
    location: '',
    province: '',
    district: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [layoutSwapped, setLayoutSwapped] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setLayoutSwapped(true))
    })
    return () => cancelAnimationFrame(id)
  }, [])

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.email && !form.phone) {
      setError('Provide either email or phone number.')
      return
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (form.password !== form.password_confirm) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const payload = {
        ...form,
        email: form.email || undefined,
        phone: form.phone || undefined,
      }
      await register(payload)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`login-page-wrapper ${layoutSwapped ? 'auth-panels-swapped' : ''}`}>
      <div className="login-top-bar"></div>
      <div className="login-layout">
        {/* Left Panel */}
        <div className="login-left-panel">
          <div className="login-left-content">
            <h1 className="login-welcome-title">Welcome back!</h1>
            <p className="login-welcome-subtitle">Stay connected by logging in with your credentials and continue with your experience</p>
            <Link to="/login" className="login-signup-cta">Log in</Link>
          </div>
        </div>

        {/* Right Panel - Sign up form */}
        <div className="login-right-panel">
          <div className="login-form-container register-form-container">
            <div className="login-logo">
              <div className="logo-placeholder">🌾</div>
              <h2 className="logo-text">AGRI MARKET</h2>
            </div>
            <h2 className="login-form-title">Create your account</h2>

            <form onSubmit={handleSubmit} className="login-form register-form">
              {error && (
                <div className="error-message">{error}</div>
              )}
              <div className="form-group">
                <label htmlFor="role">I am a</label>
                <select
                  id="role"
                  value={form.role}
                  onChange={(e) => update('role', e.target.value)}
                  className="register-select"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="Enter your email"
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="e.g. +263771234567"
                />
              </div>
              <p className="form-hint register-hint">Provide at least one of email or phone.</p>
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <PasswordField
                  id="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Enter your password (min 8 characters)"
                  minLength={8}
                  disabled={loading}
                />
              </div>
              <div className="form-group">
                <label htmlFor="password_confirm">Confirm password</label>
                <PasswordField
                  id="password_confirm"
                  autoComplete="new-password"
                  value={form.password_confirm}
                  onChange={(e) => update('password_confirm', e.target.value)}
                  placeholder="Confirm your password"
                  disabled={loading}
                />
              </div>
              <div className="form-row-two">
                <div className="form-group">
                  <label htmlFor="first_name">First name</label>
                  <input
                    id="first_name"
                    value={form.first_name}
                    onChange={(e) => update('first_name', e.target.value)}
                    placeholder="First name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="last_name">Last name</label>
                  <input
                    id="last_name"
                    value={form.last_name}
                    onChange={(e) => update('last_name', e.target.value)}
                    placeholder="Last name"
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="display_name">Display name (e.g. farm or business name)</label>
                <input
                  id="display_name"
                  value={form.display_name}
                  onChange={(e) => update('display_name', e.target.value)}
                  placeholder="Display name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="location">Location</label>
                <input
                  id="location"
                  value={form.location}
                  onChange={(e) => update('location', e.target.value)}
                  placeholder="e.g. Harare"
                />
              </div>
              <div className="form-row-two">
                <div className="form-group">
                  <label htmlFor="province">Province</label>
                  <input
                    id="province"
                    value={form.province}
                    onChange={(e) => update('province', e.target.value)}
                    placeholder="Province"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="district">District</label>
                  <input
                    id="district"
                    value={form.district}
                    onChange={(e) => update('district', e.target.value)}
                    placeholder="District"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn btn-primary login-submit-btn"
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Sign up'}
              </button>
            </form>

            <p className="login-signup">
              Already have an account? <Link to="/login" className="signup-link">Log in</Link>
            </p>
          </div>
        </div>
      </div>

      <div className="login-page-footer">
        <div className="footer-left">
          <span className="footer-brand">AGRI MARKET ZW</span>
        </div>
        <div className="footer-right">
          <span>© All rights reserved by Agri Market Zimbabwe 2025</span>
        </div>
      </div>
    </div>
  )
}
