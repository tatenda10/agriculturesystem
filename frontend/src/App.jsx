import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Dashboard from './pages/Dashboard'
import MyProduce from './pages/MyProduce'
import Deliveries from './pages/Deliveries'
import Orders from './pages/Orders'
import PriceInsights from './pages/PriceInsights'
import Messages from './pages/Messages'
import PaymentEarnings from './pages/PaymentEarnings'
import BrowseProduce from './pages/BrowseProduce'
import Support from './pages/Support'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="main"><p>Loading…</p></div>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <div className="main"><p>Loading…</p></div>
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="my-produce" element={<ProtectedRoute><MyProduce /></ProtectedRoute>} />
          <Route path="orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="price-insights" element={<ProtectedRoute><PriceInsights /></ProtectedRoute>} />
          <Route path="messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
          <Route path="payment-earnings" element={<ProtectedRoute><PaymentEarnings /></ProtectedRoute>} />
          <Route path="deliveries" element={<ProtectedRoute><Deliveries /></ProtectedRoute>} />
          <Route path="help" element={<ProtectedRoute><Support /></ProtectedRoute>} />
          <Route path="browse" element={<ProtectedRoute><BrowseProduce /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
