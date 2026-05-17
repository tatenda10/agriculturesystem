import { useEffect, useMemo, useState } from 'react'
import { FiEdit, FiEye, FiPlus, FiSearch, FiTrash } from 'react-icons/fi'
import { deliveries, orders } from '../api/client'
import { normalizeDelivery, normalizeOrder, toArray } from '../utils/marketplace'

const initialForm = {
  order: '',
  pickup_location: '',
  dropoff_location: '',
  driver_name: '',
  driver_phone: '',
  status: 'scheduled',
  scheduled_date: '',
  notes: '',
}

function sanitizePhone(value) {
  return value.replace(/\D/g, '')
}

export default function Deliveries() {
  const [items, setItems] = useState([])
  const [availableOrders, setAvailableOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [deliveryData, orderData] = await Promise.all([deliveries.list(), orders.list()])
      setItems(toArray(deliveryData).map(normalizeDelivery))
      setAvailableOrders(toArray(orderData).map((item) => normalizeOrder(item, 'farmer')))
    } catch (err) {
      setError(err.message || 'Failed to load deliveries.')
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return items.filter((item) => {
      const matchesSearch =
        !query ||
        item.orderNumber.toLowerCase().includes(query) ||
        item.customerName.toLowerCase().includes(query) ||
        item.produce.toLowerCase().includes(query) ||
        item.dropoffLocation.toLowerCase().includes(query)

      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [items, searchTerm, statusFilter])

  const eligibleOrders = useMemo(() => {
    const assignedOrders = new Set(
      items
        .filter((item) => item.orderId !== editingItem?.orderId)
        .map((item) => String(item.orderId))
    )

    return availableOrders.filter((order) => {
      if (editingItem && String(order.id) === String(editingItem.orderId)) return true
      if (assignedOrders.has(String(order.id))) return false
      return order.status === 'confirmed'
    })
  }, [availableOrders, editingItem, items])

  function openCreateForm() {
    setEditingItem(null)
    setForm(initialForm)
    setShowForm(true)
    setMessage('')
    setError('')
  }

  function openEditForm(item) {
    setEditingItem(item)
    setForm({
      order: String(item.orderId),
      pickup_location: item.pickupLocation,
      dropoff_location: item.dropoffLocation,
      driver_name: item.driverName,
      driver_phone: item.driverPhone,
      status: item.status,
      scheduled_date: item.deliveryDate ? item.deliveryDate.slice(0, 16) : '',
      notes: item.notes,
    })
    setShowForm(true)
    setMessage('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const payload = {
        ...form,
        driver_phone: sanitizePhone(form.driver_phone),
      }

      if (editingItem) {
        await deliveries.update(editingItem.id, payload)
        setMessage('Delivery updated successfully.')
      } else {
        await deliveries.create(payload)
        setMessage('Delivery added successfully.')
      }
      setShowForm(false)
      setEditingItem(null)
      setForm(initialForm)
      await loadData()
    } catch (err) {
      setError(err.message || 'Could not save delivery.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(`Delete delivery for ${item.orderNumber}?`)
    if (!confirmed) return

    try {
      await deliveries.delete(item.id)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      setMessage('Delivery deleted successfully.')
    } catch (err) {
      setError(err.message || 'Could not delete delivery.')
    }
  }

  return (
    <div className="reports-container">
      <div className="report-header">
        <div className="report-header-content">
          <h2 className="report-title">Deliveries</h2>
          <p className="report-subtitle">Search works, new deliveries save and show up, and delivery records now use your actual orders.</p>
        </div>
        <button type="button" className="btn-checklist" onClick={openCreateForm}>
          <FiPlus />
          Add Delivery
        </button>
      </div>

      <div className="report-filters">
        <div className="report-filters-left">
          <div className="filter-group orders-search-group">
            <div className="search-input-wrapper">
              <FiSearch className="search-icon" />
              <input
                type="text"
                className="filter-input search-input"
                placeholder="Search by order, customer, produce, or destination..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status:</label>
            <select className="filter-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_transit">In transit</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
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
            <p>Loading deliveries...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="orders-empty-state">
            <p>{items.length === 0 ? 'No deliveries have been added yet.' : 'No deliveries found for that search.'}</p>
          </div>
        ) : (
          <div className="dashboard-recent-list orders-list">
            {filteredItems.map((item) => (
              <div key={item.id} className="dashboard-recent-item orders-card">
                <div className="dashboard-recent-item-header orders-card-header">
                  <div className="orders-card-title-block">
                    <h3 className="dashboard-recent-item-title">{item.orderNumber}</h3>
                    <div className="dashboard-recent-item-meta orders-meta-grid">
                      <span className="dashboard-recent-meta-item">{item.customerName || 'Buyer'}</span>
                      <span className="dashboard-recent-meta-item">{item.produce}</span>
                      <span className="dashboard-recent-meta-item">{item.quantity} {item.unit}</span>
                    </div>
                  </div>
                  <span className="dashboard-recent-badge dashboard-recent-badge-primary">{item.status}</span>
                </div>

                <div className="dashboard-recent-item-meta orders-meta-grid">
                  <span className="dashboard-recent-meta-item">{item.pickupLocation}</span>
                  <span className="dashboard-recent-meta-item">to {item.dropoffLocation}</span>
                  <span className="dashboard-recent-meta-item">
                    {item.deliveryDate ? new Date(item.deliveryDate).toLocaleString() : 'No date'}
                  </span>
                </div>

                {item.notes && (
                  <div className="orders-note-box">
                    <strong>Notes:</strong> {item.notes}
                  </div>
                )}

                <div className="orders-actions">
                  <button type="button" className="btn btn-link orders-link-btn" onClick={() => setSelectedItem(item)}>
                    <FiEye />
                    View
                  </button>
                  <button type="button" className="btn btn-secondary orders-action-btn" onClick={() => openEditForm(item)}>
                    <FiEdit />
                    Edit
                  </button>
                  <button type="button" className="btn btn-secondary orders-action-btn orders-action-btn-danger" onClick={() => handleDelete(item)}>
                    <FiTrash />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '760px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{editingItem ? 'Edit Delivery' : 'Add Delivery'}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowForm(false)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="orders-details-grid">
                  <label className="orders-detail-span">
                    <strong>Order</strong>
                    <select className="form-control" value={form.order} onChange={(event) => setForm({ ...form, order: event.target.value })} required disabled={!!editingItem}>
                      <option value="">{eligibleOrders.length ? 'Select confirmed order' : 'No confirmed orders available'}</option>
                      {eligibleOrders.map((order) => (
                        <option key={order.id} value={order.id}>
                          {order.orderNumber} - {order.produceName} - {order.counterparty?.name || 'Buyer'}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <strong>Pickup Location</strong>
                    <input className="form-control" value={form.pickup_location} onChange={(event) => setForm({ ...form, pickup_location: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Dropoff Location</strong>
                    <input className="form-control" value={form.dropoff_location} onChange={(event) => setForm({ ...form, dropoff_location: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Driver Name</strong>
                    <input className="form-control" value={form.driver_name} onChange={(event) => setForm({ ...form, driver_name: event.target.value })} />
                  </label>
                  <label>
                    <strong>Driver Phone</strong>
                    <input
                      className="form-control"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Digits only"
                      value={form.driver_phone}
                      onChange={(event) => setForm({ ...form, driver_phone: sanitizePhone(event.target.value) })}
                    />
                  </label>
                  <label>
                    <strong>Status</strong>
                    <select className="form-control" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                      <option value="scheduled">Scheduled</option>
                      <option value="in_transit">In transit</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </label>
                  <label className="orders-detail-span">
                    <strong>Scheduled Date</strong>
                    <input className="form-control" type="datetime-local" value={form.scheduled_date} onChange={(event) => setForm({ ...form, scheduled_date: event.target.value })} required />
                  </label>
                  <label className="orders-detail-span">
                    <strong>Notes</strong>
                    <textarea className="form-control" rows="4" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })}></textarea>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="modal-btn modal-btn-cancel" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="modal-btn modal-btn-confirm" disabled={saving}>
                  {saving ? 'Saving...' : editingItem ? 'Update Delivery' : 'Add Delivery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedItem && (
        <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Delivery Details</h3>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedItem(null)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="orders-details-grid">
                <div><strong>Order Number:</strong> {selectedItem.orderNumber}</div>
                <div><strong>Customer:</strong> {selectedItem.customerName}</div>
                <div><strong>Produce:</strong> {selectedItem.produce}</div>
                <div><strong>Quantity:</strong> {selectedItem.quantity} {selectedItem.unit}</div>
                <div><strong>Driver:</strong> {selectedItem.driverName || 'Not assigned'}</div>
                <div><strong>Driver Phone:</strong> {selectedItem.driverPhone || 'Not provided'}</div>
                <div><strong>Status:</strong> {selectedItem.status}</div>
                <div><strong>Scheduled:</strong> {selectedItem.deliveryDate ? new Date(selectedItem.deliveryDate).toLocaleString() : 'N/A'}</div>
                <div className="orders-detail-span"><strong>Route:</strong> {selectedItem.pickupLocation} to {selectedItem.dropoffLocation}</div>
                {selectedItem.notes && <div className="orders-detail-span"><strong>Notes:</strong> {selectedItem.notes}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="modal-btn modal-btn-confirm" onClick={() => setSelectedItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
