import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { isAuthenticated, user } = useAuth()

  return (
    <>
      <div className="card" style={{ textAlign: 'center', padding: '2rem 1.25rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
          Agri Market Zimbabwe
        </h1>
        <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>
          Connect smallholder farmers and buyers. Works in low-connectivity areas.
        </p>
        {isAuthenticated ? (
          <p>
            Welcome back, {user?.profile?.display_name || user?.first_name || user?.email || user?.phone || 'user'}.
            <br />
            <Link to="/dashboard">Go to Dashboard</Link> · <Link to="/profile">Profile</Link>
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '280px', margin: '0 auto' }}>
            <Link to="/register" className="btn btn-primary">Register as Farmer or Buyer</Link>
            <Link to="/login" className="btn btn-secondary">Login</Link>
          </div>
        )}
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>How it works</h2>
        <ul style={{ paddingLeft: '1.25rem', color: 'var(--color-text-muted)', margin: 0 }}>
          <li>Farmers list produce (name, quantity, price, location)</li>
          <li>Buyers browse, search, and place orders</li>
          <li>AI suggests fair prices based on recent listings</li>
          <li>Lightweight and mobile-friendly</li>
        </ul>
      </div>
    </>
  )
}
