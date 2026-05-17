import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  FiGrid,
  FiPackage,
  FiShoppingCart,
  FiTrendingUp,
  FiMessageSquare,
  FiCreditCard,
  FiTruck,
  FiUser,
  FiHelpCircle,
  FiSearch,
  FiHome,
} from 'react-icons/fi'
import { getNavItemsForRole } from './navigationConfig'

const iconMap = {
  dashboard: FiGrid,
  produce: FiPackage,
  orders: FiShoppingCart,
  'price-insights': FiTrendingUp,
  messages: FiMessageSquare,
  'payment-earnings': FiCreditCard,
  deliveries: FiTruck,
  profile: FiUser,
  help: FiHelpCircle,
  browse: FiSearch,
  home: FiHome,
}

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth()
  const navItems = getNavItemsForRole(user?.role)

  return (
    <>
      {open && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Escape' && onClose()}
          aria-label="Close menu"
        />
      )}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span className="sidebar-logo">Agri Market ZW</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(({ to, label, iconKey }) => {
            const IconComponent = iconMap[iconKey] || FiGrid

            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <span className="nav-item-icon">
                  <IconComponent />
                </span>
                <span className="nav-item-label">{label}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
