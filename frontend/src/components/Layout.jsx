import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopNavBar from './TopNavBar'

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const fullWidthPages = new Set(['/dashboard', '/my-produce', '/orders', '/deliveries', '/browse', '/messages', '/price-insights'])
  const isFullWidthPage = fullWidthPages.has(location.pathname)

  return (
    <div className="dashboard-container">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="main-content">
        <TopNavBar onMenuClick={() => setSidebarOpen(true)} />
        <div className="main-content-scrollable">
          {isFullWidthPage ? (
            <Outlet />
          ) : (
            <div className="main">
              <Outlet />
            </div>
          )}
        </div>
        <footer className="footer app-footer">
          Agri Market Zimbabwe · Farmer and buyer marketplace
        </footer>
      </main>
    </div>
  )
}
