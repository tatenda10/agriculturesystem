import { useEffect, useMemo, useState } from 'react'
import { FiCalendar, FiEye, FiMapPin, FiPackage, FiSearch, FiTruck, FiUser } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { orders } from '../api/client'
import { formatPersonName, normalizeOrder, toArray } from '../utils/marketplace'

export default function Orders() {
  const { user } = useAuth()
  const [orderList, setOrderList] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadOrders()
  }, [user?.role])

  async function loadOrders() {
    setLoading(true)
    setError('')
    try {
      const data = await orders.list()
      setOrderList(toArray(data).map((item) => normalizeOrder(item, user?.role)))
    } catch (err) {
      setError(err.message || 'Failed to load orders.')
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return orderList.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter
      const contact = formatPersonName(order.counterparty).toLowerCase()
      const matchesSearch =
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.produceName.toLowerCase().includes(query) ||
        contact.includes(query) ||
        order.deliveryAddress.toLowerCase().includes(query)

      return matchesStatus && matchesSearch
    })
  }, [orderList, searchTerm, statusFilter])

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'delivered':
        return 'dashboard-recent-badge-success'
      case 'cancelled':
        return 'dashboard-recent-badge-danger'
      case 'confirmed':
        return 'dashboard-recent-badge-primary'
      case 'pending':
      default:
        return 'dashboard-recent-badge-warning'
    }
  }

  async function handleStatusUpdate(orderId, newStatus) {
    setMessage('')
    setError('')
    try {
      await orders.updateStatus(orderId, newStatus)
      setOrderList((current) =>
        current.map((order) => (order.id === orderId ? { ...order, status: newStatus } : order))
      )
      setMessage(`Order status updated to ${newStatus}.`)
    } catch (err) {
      setError(err.message || 'Could not update order status.')
    }
  }

  return (
    <div className="reports-container orders-page">
      <div className="report-header">
        <div className="report-header-content">
          <h2 className="report-title">{user?.role === 'farmer' ? 'Orders Received' : 'My Orders'}</h2>
          <p className="report-subtitle">
            Search now shows results properly, and orders opened from the dashboard route back to this page instead of a broken detail URL.
          </p>
        </div>
      </div>

      <div className="report-filters">
        <div className="report-filters-left">
          <div className="filter-group">
            <label className="filter-label">Status:</label>
            <select className="filter-input orders-filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All Orders</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="filter-group orders-search-group">
            <div className="search-input-wrapper">
              <FiSearch className="search-icon" />
              <input
                type="text"
                className="filter-input search-input"
                placeholder="Search by order number, person, produce, or address..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="table-footer-left">
          {filteredOrders.length > 0 ? `${filteredOrders.length} result(s) found.` : 'No orders found.'}
        </div>
      </div>

      {(message || error) && (
        <div className={`alert ${error ? 'alert-error' : 'alert-success'}`} style={{ margin: '0 24px 16px' }}>
          {error || message}
        </div>
      )}

      <div className="report-content-container orders-content-container" style={{ padding: 0 }}>
        {loading ? (
          <div className="orders-empty-state">
            <div className="loading-spinner"></div>
            <p>Loading orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-empty-state">
            <p>No orders found matching your search.</p>
          </div>
        ) : (
          <div className="dashboard-recent-list orders-list">
            {filteredOrders.map((order) => (
              <div key={order.id} className="dashboard-recent-item orders-card">
                <div className="dashboard-recent-item-header orders-card-header">
                  <div className="orders-card-title-block">
                    <h3 className="dashboard-recent-item-title">{order.orderNumber}</h3>
                    <div className="dashboard-recent-item-meta orders-meta-grid">
                      <span className="dashboard-recent-meta-item">
                        <FiPackage />
                        {order.produceName}
                      </span>
                      <span className="dashboard-recent-meta-item">
                        {order.quantity} {order.produceUnit}
                      </span>
                      <span className="dashboard-recent-meta-item">ZWL {order.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="orders-card-badges">
                    <span className={`dashboard-recent-badge ${getStatusBadgeClass(order.status)}`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                <div className="dashboard-recent-item-meta orders-meta-grid">
                  <span className="dashboard-recent-meta-item">
                    <FiUser />
                    {formatPersonName(order.counterparty)}
                  </span>
                  <span className="dashboard-recent-meta-item">
                    <FiCalendar />
                    Ordered {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                  </span>
                  <span className="dashboard-recent-meta-item">
                    <FiTruck />
                    Delivery {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>

                <div className="dashboard-recent-item-meta orders-meta-grid" style={{ marginTop: '12px' }}>
                  <span className="dashboard-recent-meta-item">
                    <FiMapPin />
                    {order.deliveryAddress}
                  </span>
                </div>

                {order.notes && (
                  <div className="orders-note-box">
                    <strong>Note:</strong> {order.notes}
                  </div>
                )}

                <div className="orders-actions">
                  {user?.role === 'farmer' && order.status === 'pending' && (
                    <>
                      <button type="button" className="btn btn-secondary orders-action-btn" onClick={() => handleStatusUpdate(order.id, 'confirmed')}>
                        Confirm Order
                      </button>
                      <button type="button" className="btn btn-secondary orders-action-btn orders-action-btn-danger" onClick={() => handleStatusUpdate(order.id, 'cancelled')}>
                        Cancel
                      </button>
                    </>
                  )}
                  {user?.role === 'farmer' && order.status === 'confirmed' && (
                    <button type="button" className="btn btn-secondary orders-action-btn" onClick={() => handleStatusUpdate(order.id, 'delivered')}>
                      Mark as Delivered
                    </button>
                  )}
                  <button type="button" className="btn btn-link orders-action-btn orders-link-btn" onClick={() => setSelectedOrder(order)}>
                    <FiEye />
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Order Details</h3>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedOrder(null)} aria-label="Close order details">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="orders-details-grid">
                <div><strong>Order Number:</strong> {selectedOrder.orderNumber}</div>
                <div><strong>{user?.role === 'farmer' ? 'Buyer' : 'Seller'}:</strong> {formatPersonName(selectedOrder.counterparty)}</div>
                <div><strong>Email:</strong> {selectedOrder.counterparty?.email || 'N/A'}</div>
                <div><strong>Phone:</strong> {selectedOrder.counterparty?.phone || 'N/A'}</div>
                <div><strong>Produce:</strong> {selectedOrder.produceName}</div>
                <div><strong>Quantity:</strong> {selectedOrder.quantity} {selectedOrder.produceUnit}</div>
                <div><strong>Unit Price:</strong> ZWL {selectedOrder.unitPrice.toLocaleString()}</div>
                <div><strong>Total Amount:</strong> ZWL {selectedOrder.totalAmount.toLocaleString()}</div>
                <div><strong>Status:</strong> {selectedOrder.status}</div>
                <div><strong>Delivery Date:</strong> {selectedOrder.deliveryDate ? new Date(selectedOrder.deliveryDate).toLocaleDateString() : 'N/A'}</div>
                <div className="orders-detail-span"><strong>Delivery Address:</strong> {selectedOrder.deliveryAddress}</div>
                {selectedOrder.notes && <div className="orders-detail-span"><strong>Notes:</strong> {selectedOrder.notes}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="modal-btn modal-btn-confirm" onClick={() => setSelectedOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
