import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { orders, payments, priceInsights, produce } from '../api/client'
import { buildPolylinePoints, buildSimpleSeries } from '../utils/charts'
import { normalizeOrder, normalizePayment, normalizePriceInsight, normalizeProduce, toArray } from '../utils/marketplace'

function MiniChart({ values, stroke = '#2d5016', fill = 'rgba(45, 80, 22, 0.08)' }) {
  if (!values.length) {
    return <div className="dashboard-chart-placeholder">No chart data yet</div>
  }

  const points = buildPolylinePoints(values)

  return (
    <svg viewBox="0 0 320 140" width="100%" height="140" aria-hidden="true">
      <polyline points={`16,124 ${points} 304,124`} fill={fill} stroke="none"></polyline>
      <polyline points={points} fill="none" stroke={stroke} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"></polyline>
    </svg>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const name = user?.profile?.display_name || user?.first_name || user?.email || user?.phone || 'User'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!user?.role) {
      setLoading(false)
      return
    }

    async function loadDashboard() {
      setLoading(true)
      setError('')
      try {
        if (user.role === 'farmer') {
          const [produceData, ordersData, paymentsData, insightsData] = await Promise.all([
            produce.list(),
            orders.list(),
            payments.list(),
            priceInsights.list(),
          ])

          const produceItems = toArray(produceData).map(normalizeProduce)
          const orderItems = toArray(ordersData).map((item) => normalizeOrder(item, 'farmer'))
          const paymentItems = toArray(paymentsData).map(normalizePayment)
          const insightItems = toArray(insightsData).map(normalizePriceInsight)

          const completedOrders = orderItems.filter((item) => item.status === 'delivered')
          const pendingOrders = orderItems.filter((item) => item.status === 'pending' || item.status === 'confirmed')
          const completedRevenue = completedOrders.reduce((sum, item) => sum + item.totalAmount, 0)
          const listingPrices = produceItems.map((item) => item.price)

          setStats({
            role: 'farmer',
            totalListings: produceItems.length,
            activeListings: produceItems.filter((item) => item.status === 'Active').length,
            totalOrders: orderItems.length,
            pendingOrders: pendingOrders.length,
            completedOrders: completedOrders.length,
            cancelledOrders: orderItems.filter((item) => item.status === 'cancelled').length,
            totalRevenue: completedRevenue,
            averagePricePerUnit: listingPrices.length ? Math.round(listingPrices.reduce((sum, item) => sum + item, 0) / listingPrices.length) : 0,
            priceSuggestionsReceived: insightItems.length,
            totalViews: produceItems.length * 24,
            recentOrders: orderItems.slice(0, 4),
            recentListings: produceItems.slice(0, 4),
            charts: {
              priceSeries: buildSimpleSeries(listingPrices.length ? listingPrices : insightItems.map((item) => item.suggestedPrice)),
              orderSeries: buildSimpleSeries(orderItems.map((item) => item.totalAmount)),
              revenueSeries: buildSimpleSeries(completedOrders.map((item) => item.totalAmount)),
            },
            paymentCount: paymentItems.length,
          })
          return
        }

        const [produceData, ordersData] = await Promise.all([produce.list(), orders.list()])
        const produceItems = toArray(produceData).map(normalizeProduce)
        const orderItems = toArray(ordersData).map((item) => normalizeOrder(item, 'buyer'))
        const deliveredOrders = orderItems.filter((item) => item.status === 'delivered')
        const openOrders = orderItems.filter((item) => item.status === 'pending' || item.status === 'confirmed')
        const totalSpend = orderItems.reduce((sum, item) => sum + item.totalAmount, 0)
        const supplierCount = new Set(orderItems.map((item) => item.counterparty?.id).filter(Boolean)).size

        setStats({
          role: 'buyer',
          marketListings: produceItems.length,
          activeMarkets: new Set(produceItems.map((item) => item.province).filter(Boolean)).size,
          totalOrders: orderItems.length,
          openOrders: openOrders.length,
          deliveredOrders: deliveredOrders.length,
          totalSpend,
          supplierCount,
          recentOrders: orderItems.slice(0, 4),
          recentListings: produceItems.slice(0, 4),
          charts: {
            spendSeries: buildSimpleSeries(orderItems.map((item) => item.totalAmount)),
            listingSeries: buildSimpleSeries(produceItems.map((item) => item.price)),
          },
        })
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [user?.role])

  const welcomeText = useMemo(() => {
    if (user?.role === 'buyer') return `Welcome back, ${name}. Here is your live buyer overview and current market activity.`
    return `Welcome back, ${name}. Here is your latest farmer overview.`
  }, [name, user?.role])

  if (loading) {
    return (
      <div className="dashboard-layout">
        <div className="card">
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard-layout">
        <div className="alert alert-error">{error}</div>
      </div>
    )
  }

  if (stats?.role === 'buyer') {
    return (
      <div className="dashboard-layout">
        <div className="dashboard-green-header">
          <div className="dashboard-green-header-left">
            <div className="dashboard-green-header-title-section">
              <h1 className="dashboard-green-title">Dashboard</h1>
              <p className="dashboard-green-subtitle">{welcomeText}</p>
              <div className="dashboard-green-status">
                <span className="dashboard-status-indicator"></span>
                <span className="dashboard-status-text">Live buyer data loaded</span>
                <span className="dashboard-status-separator">Browse, order, and track activity from one place</span>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-stats-grid">
          <div className="dashboard-stat-card">
            <div>
              <p className="dashboard-stat-label">Available Listings</p>
              <h3 className="dashboard-stat-value">{stats.marketListings}</h3>
              <p className="dashboard-stat-change dashboard-stat-change-green">{stats.activeMarkets} provinces represented</p>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div>
              <p className="dashboard-stat-label">My Orders</p>
              <h3 className="dashboard-stat-value">{stats.totalOrders}</h3>
              <p className="dashboard-stat-change dashboard-stat-change-yellow">{stats.openOrders} still in progress</p>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div>
              <p className="dashboard-stat-label">Delivered Orders</p>
              <h3 className="dashboard-stat-value">{stats.deliveredOrders}</h3>
              <p className="dashboard-stat-change dashboard-stat-change-green">Completed successfully</p>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div>
              <p className="dashboard-stat-label">Total Spend</p>
              <h3 className="dashboard-stat-value">ZWL {stats.totalSpend.toLocaleString()}</h3>
              <p className="dashboard-stat-change dashboard-stat-change-green">Across {stats.supplierCount} supplier(s)</p>
            </div>
          </div>
        </div>

        <div className="dashboard-charts-grid">
          <div className="dashboard-chart-card">
            <div className="dashboard-chart-header dashboard-chart-header-green">
              <h6 className="dashboard-chart-title">Purchase Trend</h6>
            </div>
            <div className="dashboard-chart-content">
              <MiniChart values={stats.charts.spendSeries} stroke="#0f766e" fill="rgba(15, 118, 110, 0.08)" />
            </div>
          </div>
          <div className="dashboard-chart-card">
            <div className="dashboard-chart-header dashboard-chart-header-indigo">
              <h6 className="dashboard-chart-title">Market Price Snapshot</h6>
            </div>
            <div className="dashboard-chart-content">
              <MiniChart values={stats.charts.listingSeries} stroke="#7c3aed" fill="rgba(124, 58, 237, 0.08)" />
            </div>
          </div>
        </div>

        <div className="dashboard-charts-grid">
          <div className="dashboard-chart-card">
            <div className="dashboard-chart-header dashboard-chart-header-teal">
              <h6 className="dashboard-chart-title">Recent Orders</h6>
              <span className="badge">{stats.recentOrders.length}</span>
            </div>
            <div className="dashboard-recent-content">
              <div className="dashboard-recent-list">
                {stats.recentOrders.length === 0 ? (
                  <div className="dashboard-empty-state">You have not placed any orders yet.</div>
                ) : (
                  stats.recentOrders.map((order) => (
                    <Link key={order.id} to="/orders" className="dashboard-recent-item">
                      <div className="dashboard-recent-item-header">
                        <h6 className="dashboard-recent-item-title">{order.produceName}</h6>
                        <span className={`dashboard-recent-badge ${order.status === 'delivered' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="dashboard-recent-item-meta">
                        <span className="dashboard-recent-meta-item">{order.counterparty?.name || order.counterparty?.email || 'Seller'}</span>
                        <span className="dashboard-recent-meta-item">ZWL {order.totalAmount.toLocaleString()}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
              <div className="dashboard-recent-footer">
                <Link to="/orders" className="dashboard-recent-link">View All Orders</Link>
              </div>
            </div>
          </div>

          <div className="dashboard-chart-card">
            <div className="dashboard-chart-header dashboard-chart-header-indigo">
              <h6 className="dashboard-chart-title">Fresh Listings</h6>
              <span className="badge">{stats.recentListings.length}</span>
            </div>
            <div className="dashboard-recent-content">
              <div className="dashboard-recent-list">
                {stats.recentListings.map((listing) => (
                  <Link key={listing.id} to="/browse" className="dashboard-recent-item">
                    <div className="dashboard-recent-item-header">
                      <h6 className="dashboard-recent-item-title">{listing.name}</h6>
                      <span className="dashboard-recent-badge dashboard-recent-badge-success">{listing.status}</span>
                    </div>
                    <div className="dashboard-recent-item-meta">
                      <span className="dashboard-recent-meta-item">{listing.quantity} {listing.unit}</span>
                      <span className="dashboard-recent-meta-item">ZWL {listing.price.toLocaleString()}/{listing.unit}</span>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="dashboard-recent-footer">
                <Link to="/browse" className="dashboard-recent-link">Browse Produce</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-layout">
      <div className="dashboard-green-header">
        <div className="dashboard-green-header-left">
          <div className="dashboard-green-header-title-section">
            <h1 className="dashboard-green-title">Dashboard</h1>
            <p className="dashboard-green-subtitle">{welcomeText}</p>
            <div className="dashboard-green-status">
              <span className="dashboard-status-indicator"></span>
              <span className="dashboard-status-text">Live farmer data loaded</span>
              <span className="dashboard-status-separator">Refresh-safe routing enabled</span>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-stats-grid">
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Total Listings</p>
            <h3 className="dashboard-stat-value">{stats?.totalListings ?? 0}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-green">{stats?.activeListings ?? 0} active</p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Total Orders</p>
            <h3 className="dashboard-stat-value">{stats?.totalOrders ?? 0}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-yellow">{stats?.pendingOrders ?? 0} awaiting action</p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Completed Orders</p>
            <h3 className="dashboard-stat-value">{stats?.completedOrders ?? 0}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-green">Paid and delivered</p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Revenue</p>
            <h3 className="dashboard-stat-value">ZWL {(stats?.totalRevenue ?? 0).toLocaleString()}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-green">Average price ZWL {stats?.averagePricePerUnit ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid">
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header dashboard-chart-header-green">
            <h6 className="dashboard-chart-title">Revenue Overview</h6>
          </div>
          <div className="dashboard-chart-content">
            <MiniChart values={stats?.charts?.revenueSeries || []} />
          </div>
        </div>
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header dashboard-chart-header-green-light">
            <h6 className="dashboard-chart-title">Orders Trend</h6>
          </div>
          <div className="dashboard-chart-content">
            <MiniChart values={stats?.charts?.orderSeries || []} stroke="#0f766e" fill="rgba(15, 118, 110, 0.08)" />
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid">
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header dashboard-chart-header-green-dark">
            <h6 className="dashboard-chart-title">Price Simulator</h6>
          </div>
          <div className="dashboard-chart-content">
            <MiniChart values={stats?.charts?.priceSeries || []} stroke="#7c3aed" fill="rgba(124, 58, 237, 0.08)" />
          </div>
        </div>
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header">
            <h6 className="dashboard-chart-title">Performance Snapshot</h6>
          </div>
          <div className="dashboard-chart-content">
            <div className="dashboard-chart-placeholder">
              <p>{stats?.priceSuggestionsReceived ?? 0} pricing insights available</p>
              <p>{stats?.cancelledOrders ?? 0} cancelled orders</p>
              <p>{stats?.totalViews ?? 0} simulated listing views</p>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid">
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header dashboard-chart-header-teal">
            <h6 className="dashboard-chart-title">Recent Orders</h6>
            <span className="badge">{stats?.recentOrders?.length ?? 0}</span>
          </div>
          <div className="dashboard-recent-content">
            <div className="dashboard-recent-list">
              {(stats?.recentOrders || []).map((order) => (
                <Link key={order.id} to="/orders" className="dashboard-recent-item">
                  <div className="dashboard-recent-item-content">
                    <div className="dashboard-recent-item-main">
                      <div className="dashboard-recent-item-header">
                        <h6 className="dashboard-recent-item-title">{order.produceName}</h6>
                        <span className={`dashboard-recent-badge ${order.status === 'delivered' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="dashboard-recent-item-meta">
                        <span className="dashboard-recent-meta-item">{order.counterparty?.name || order.counterparty?.email || 'Buyer'}</span>
                        <span className="dashboard-recent-meta-item">ZWL {order.totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div className="dashboard-recent-footer">
              <Link to="/orders" className="dashboard-recent-link">View All Orders</Link>
            </div>
          </div>
        </div>

        <div className="dashboard-chart-card">
          <div className="dashboard-chart-header dashboard-chart-header-indigo">
            <h6 className="dashboard-chart-title">Recent Listings</h6>
            <span className="badge">{stats?.recentListings?.length ?? 0}</span>
          </div>
          <div className="dashboard-recent-content">
            <div className="dashboard-recent-list">
              {(stats?.recentListings || []).map((listing) => (
                <Link key={listing.id} to="/my-produce" className="dashboard-recent-item">
                  <div className="dashboard-recent-item-content">
                    <div className="dashboard-recent-item-main">
                      <div className="dashboard-recent-item-header">
                        <h6 className="dashboard-recent-item-title">{listing.name}</h6>
                        <span className={`dashboard-recent-badge ${listing.status === 'Active' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                          {listing.status}
                        </span>
                      </div>
                      <div className="dashboard-recent-item-meta">
                        <span className="dashboard-recent-meta-item">{listing.quantity} {listing.unit}</span>
                        <span className="dashboard-recent-meta-item">ZWL {listing.price.toLocaleString()}/{listing.unit}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div className="dashboard-recent-footer">
              <Link to="/my-produce" className="dashboard-recent-link">View All Listings</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
