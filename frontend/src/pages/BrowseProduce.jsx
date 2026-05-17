import { useEffect, useMemo, useState } from 'react'
import { FiEye, FiPackage, FiSearch, FiShoppingCart } from 'react-icons/fi'
import { orders, produce } from '../api/client'
import { normalizeProduce, toArray } from '../utils/marketplace'

const initialOrderForm = {
  quantity: '',
  delivery_address: '',
  delivery_date: '',
  notes: '',
}

export default function BrowseProduce() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedProduce, setSelectedProduce] = useState(null)
  const [orderingProduce, setOrderingProduce] = useState(null)
  const [orderForm, setOrderForm] = useState(initialOrderForm)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadProduce()
  }, [])

  async function loadProduce() {
    setLoading(true)
    setError('')
    try {
      const data = await produce.list()
      setItems(toArray(data).map(normalizeProduce))
    } catch (err) {
      setError(err.message || 'Failed to load produce.')
    } finally {
      setLoading(false)
    }
  }

  const categories = useMemo(() => ['all', ...Array.from(new Set(items.map((item) => item.category).filter(Boolean)))], [items])

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return items.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.province.toLowerCase().includes(query) ||
        item.district.toLowerCase().includes(query) ||
        item.farmerName.toLowerCase().includes(query)

      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      return matchesSearch && matchesCategory && item.status === 'Active'
    })
  }, [items, searchTerm, categoryFilter])

  function openOrderModal(item) {
    setOrderingProduce(item)
    setOrderForm(initialOrderForm)
    setMessage('')
    setError('')
  }

  async function handlePlaceOrder(event) {
    event.preventDefault()
    if (!orderingProduce) return

    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      await orders.create({
        produce: orderingProduce.id,
        quantity: orderForm.quantity,
        delivery_address: orderForm.delivery_address,
        delivery_date: orderForm.delivery_date,
        notes: orderForm.notes,
      })

      setMessage(`Order placed successfully for ${orderingProduce.name}.`)
      setOrderingProduce(null)
      setOrderForm(initialOrderForm)
      await loadProduce()
    } catch (err) {
      setError(err.message || 'Failed to place order.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="reports-container">
      <div className="report-header">
        <div className="report-header-content">
          <h2 className="report-title">Browse Produce</h2>
          <p className="report-subtitle">Buyers can now search active farmer listings, inspect the details, and place orders directly from this page.</p>
        </div>
      </div>

      <div className="report-filters">
        <div className="report-filters-left">
          <div className="filter-group orders-search-group">
            <div className="search-input-wrapper">
              <FiSearch className="search-icon" />
              <input
                type="text"
                className="filter-input search-input"
                placeholder="Search by produce, farmer, category, or location..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Category:</label>
            <select className="filter-input" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All categories' : category}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="table-footer-left">
          {filteredItems.length} listing(s) available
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
            <p>Loading produce listings...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="orders-empty-state">
            <p>No produce found for that search.</p>
          </div>
        ) : (
          <div className="dashboard-recent-list orders-list">
            {filteredItems.map((item) => (
              <div key={item.id} className="dashboard-recent-item orders-card">
                <div className="dashboard-recent-item-header orders-card-header">
                  <div className="orders-card-title-block">
                    <h3 className="dashboard-recent-item-title">{item.name}</h3>
                    <div className="dashboard-recent-item-meta orders-meta-grid">
                      <span className="dashboard-recent-meta-item">
                        <FiPackage />
                        {item.category}
                      </span>
                      <span className="dashboard-recent-meta-item">{item.quantity} {item.unit} available</span>
                      <span className="dashboard-recent-meta-item">Seller: {item.farmerName || 'Farmer'}</span>
                    </div>
                  </div>
                  <span className="dashboard-recent-badge dashboard-recent-badge-success">Active</span>
                </div>

                <div className="dashboard-recent-item-meta orders-meta-grid">
                  <span className="dashboard-recent-meta-item">{item.location}</span>
                  <span className="dashboard-recent-meta-item">{item.district}</span>
                  <span className="dashboard-recent-meta-item">{item.province}</span>
                </div>

                {item.description && (
                  <div className="orders-note-box">
                    <strong>Description:</strong> {item.description}
                  </div>
                )}

                <div className="orders-actions">
                  <button type="button" className="btn btn-link orders-link-btn" onClick={() => setSelectedProduce(item)}>
                    <FiEye />
                    View Details
                  </button>
                  <button type="button" className="btn btn-secondary orders-action-btn" onClick={() => openOrderModal(item)}>
                    <FiShoppingCart />
                    Place Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedProduce && (
        <div className="modal-overlay" onClick={() => setSelectedProduce(null)}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Produce Details</h3>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedProduce(null)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="orders-details-grid">
                <div><strong>Name:</strong> {selectedProduce.name}</div>
                <div><strong>Category:</strong> {selectedProduce.category}</div>
                <div><strong>Seller:</strong> {selectedProduce.farmerName || 'Farmer'}</div>
                <div><strong>Contact:</strong> {selectedProduce.farmerPhone || selectedProduce.farmerEmail || 'Not provided'}</div>
                <div><strong>Available:</strong> {selectedProduce.quantity} {selectedProduce.unit}</div>
                <div><strong>Price:</strong> ZWL {selectedProduce.price.toLocaleString()}/{selectedProduce.unit}</div>
                <div><strong>Location:</strong> {selectedProduce.location}</div>
                <div><strong>Province:</strong> {selectedProduce.province}</div>
                <div className="orders-detail-span"><strong>District:</strong> {selectedProduce.district}</div>
                <div className="orders-detail-span"><strong>Description:</strong> {selectedProduce.description || 'No description provided.'}</div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="modal-btn modal-btn-cancel" onClick={() => setSelectedProduce(null)}>Close</button>
              <button type="button" className="modal-btn modal-btn-confirm" onClick={() => { setSelectedProduce(null); openOrderModal(selectedProduce) }}>
                Order This Produce
              </button>
            </div>
          </div>
        </div>
      )}

      {orderingProduce && (
        <div className="modal-overlay" onClick={() => setOrderingProduce(null)}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Place Order</h3>
              <button type="button" className="modal-close-btn" onClick={() => setOrderingProduce(null)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <form onSubmit={handlePlaceOrder}>
              <div className="modal-body">
                <div className="orders-note-box" style={{ marginBottom: '16px' }}>
                  <strong>{orderingProduce.name}</strong> from {orderingProduce.farmerName || 'Farmer'} at ZWL {orderingProduce.price.toLocaleString()}/{orderingProduce.unit}. Available stock: {orderingProduce.quantity} {orderingProduce.unit}.
                </div>
                <div className="orders-details-grid">
                  <label>
                    <strong>Quantity</strong>
                    <input
                      className="form-control"
                      type="number"
                      min="0.01"
                      max={orderingProduce.quantity}
                      step="0.01"
                      value={orderForm.quantity}
                      onChange={(event) => setOrderForm({ ...orderForm, quantity: event.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <strong>Delivery Date</strong>
                    <input
                      className="form-control"
                      type="date"
                      value={orderForm.delivery_date}
                      onChange={(event) => setOrderForm({ ...orderForm, delivery_date: event.target.value })}
                      required
                    />
                  </label>
                  <label className="orders-detail-span">
                    <strong>Delivery Address</strong>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={orderForm.delivery_address}
                      onChange={(event) => setOrderForm({ ...orderForm, delivery_address: event.target.value })}
                      required
                    />
                  </label>
                  <label className="orders-detail-span">
                    <strong>Notes</strong>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={orderForm.notes}
                      onChange={(event) => setOrderForm({ ...orderForm, notes: event.target.value })}
                    />
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="modal-btn modal-btn-cancel" onClick={() => setOrderingProduce(null)}>Cancel</button>
                <button type="submit" className="modal-btn modal-btn-confirm" disabled={submitting}>
                  {submitting ? 'Placing order...' : 'Confirm Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
