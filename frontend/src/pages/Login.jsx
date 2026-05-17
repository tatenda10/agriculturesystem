import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PasswordField from '../components/PasswordField'

export default function Login() {
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()
  const [emailOrPhone, setEmailOrPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [layoutSwapped, setLayoutSwapped] = useState(true)

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setLayoutSwapped(false))
    })
    return () => cancelAnimationFrame(id)
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    
    if (!emailOrPhone.trim() || !password) {
      setError('Email/phone and password are required')
      return
    }

    setLoading(true)
    try {
      await login(emailOrPhone.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid email/phone or password')
      console.error('Login error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`login-page-wrapper ${layoutSwapped ? 'auth-panels-swapped' : ''}`}>
      <div className="login-top-bar"></div>
      <div className="login-layout">
        {/* Left Panel - Information */}
        <div className="login-left-panel">
          <div className="login-left-content">
            <h1 className="login-welcome-title">Hey There!</h1>
            <p className="login-welcome-subtitle">begin your amazing journey with us by creating an account with us today</p>
            <Link to="/register" className="login-signup-cta">Sign up now</Link>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="login-right-panel">
          <div className="login-form-container">
            <div className="login-logo">
              <div className="logo-placeholder">🌾</div>
              <h2 className="logo-text">AGRI MARKET</h2>
            </div>
            
            <h2 className="login-form-title">Welcome back, good to see you again!</h2>
            
            <form onSubmit={handleSubmit} className="login-form">
              {error && (
                <div className="error-message">{error}</div>
              )}
              <div className="form-group">
                <label htmlFor="emailOrPhone">Email or Phone</label>
                <input
                  type="text"
                  id="emailOrPhone"
                  value={emailOrPhone}
                  onChange={(e) => { setEmailOrPhone(e.target.value); setError('') }}
                  required
                  disabled={loading}
                  placeholder="Enter your email or phone number"
                  autoComplete="username"
                />
              </div>
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <PasswordField
                  id="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError('') }}
                  required
                  disabled={loading}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary login-submit-btn"
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Log In'}
              </button>
            </form>
            
            <p className="login-signup">
              Don't have an account? <Link to="/register" className="signup-link">Sign up now</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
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
