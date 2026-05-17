import { useState, useRef, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { FiChevronDown, FiMenu } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { getNavItemsForRole, getPageTitle } from './navigationConfig'

export default function TopNavBar({ onMenuClick }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const dropdownRef = useRef(null)
  const mobileNavRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
      if (mobileNavRef.current && !mobileNavRef.current.contains(e.target)) {
        setMobileNavOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const displayName =
    user?.profile?.display_name ||
    user?.first_name ||
    (user?.email && !user.email.includes('@agri.local') ? user.email.replace(/@.*/, '') : null) ||
    user?.phone ||
    'User'

  const initial = displayName ? String(displayName).charAt(0).toUpperCase() : '?'
  const navItems = getNavItemsForRole(user?.role)
  const pageTitle = getPageTitle(location.pathname, user?.role)

  return (
    <header className="top-nav-bar">
      <div className="top-nav-primary">
        <button
          type="button"
          className="menu-toggle"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <FiMenu />
        </button>
        <div className="top-nav-heading">
          <h1 className="top-nav-title">{pageTitle}</h1>
        </div>
      </div>
      <div className="top-nav-user">
        {user && (
          <div className="top-nav-mobile-links" ref={mobileNavRef}>
            <button
              type="button"
              className="top-nav-mobile-trigger"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-expanded={mobileNavOpen}
              aria-haspopup="true"
            >
              Menu
              <FiChevronDown />
            </button>
            {mobileNavOpen && (
              <div className="top-nav-mobile-menu">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => `top-nav-mobile-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        )}
        {user ? (
          <div className="avatar-wrapper" ref={dropdownRef}>
            <button
              type="button"
              className="top-nav-avatar"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
              title={displayName}
            >
              {initial}
            </button>
            {dropdownOpen && (
              <div className="top-nav-dropdown">
                <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-color)', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {displayName}
                </div>
                <Link
                  to="/profile"
                  style={{ display: 'block', padding: '10px 16px', textDecoration: 'none', color: 'inherit' }}
                  onClick={() => setDropdownOpen(false)}
                >
                  Profile
                </Link>
                <button
                  type="button"
                  className="logout-btn"
                  onClick={() => {
                    setDropdownOpen(false)
                    logout()
                    navigate('/login')
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link to="/login" style={{ fontWeight: 600, color: 'var(--color-earth)' }}>Login</Link>
            <Link to="/register" style={{ fontWeight: 600, color: 'var(--color-earth)' }}>Register</Link>
          </>
        )}
      </div>
    </header>
  )
}
