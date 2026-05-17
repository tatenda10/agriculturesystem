import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Support() {
  const { user } = useAuth()

  return (
    <>
      <h1 className="page-title">Help and Support</h1>
      <p className="page-subtitle">Quick answers, contact guidance, and the fastest next step for your account.</p>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Common actions</h2>
        <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
          <li>If you are a buyer, start from <Link to="/browse">Browse Produce</Link> to place a new order.</li>
          <li>If you need to check an order, open <Link to="/orders">Orders</Link>.</li>
          <li>If you need to contact another user, go to <Link to="/messages">Messages</Link>.</li>
          <li>If your personal details changed, update them in <Link to="/profile">Profile</Link>.</li>
        </ul>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Need direct assistance?</h2>
        <p style={{ marginTop: 0 }}>
          Use the in-app messages page to contact the other party involved in your order first. That is the fastest option for delivery details, pricing questions, and order updates.
        </p>
        <p style={{ marginBottom: 0 }}>
          Logged in as <strong>{user?.role || 'user'}</strong>. Recommended next step:
          {' '}
          <Link to={user?.role === 'buyer' ? '/browse' : '/orders'}>
            {user?.role === 'buyer' ? 'Browse active produce listings' : 'Review your current orders'}
          </Link>
        </p>
      </div>
    </>
  )
}
