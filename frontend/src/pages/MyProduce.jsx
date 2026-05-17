import { useEffect, useMemo, useState } from 'react'
import { FiEdit, FiEye, FiPlus, FiSearch, FiTrash } from 'react-icons/fi'
import { produce } from '../api/client'
import { normalizeProduce, toArray } from '../utils/marketplace'

const categoryOptions = [
  'Root vegetables (carrots, potatoes, butternuts)',
  'Leafy vegetables (cabbage, spinach, lettuce)',
  'Fruit vegetables',
]

const unitOptions = [
  { value: 'kg', label: 'Kgs' },
  { value: 'grams', label: 'Grams' },
]

const provinceOptions = [
  'Bulawayo',
  'Harare',
  'Manicaland',
  'Mashonaland Central',
  'Mashonaland East',
  'Mashonaland West',
  'Masvingo',
  'Matabeleland North',
  'Matabeleland South',
  'Midlands',
]

const initialForm = {
  name: '',
  category: '',
  quantity: '',
  unit: 'kg',
  price_per_unit: '',
  location: '',
  province: '',
  district: '',
  description: '',
}

export default function MyProduce() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const availableCategoryOptions = useMemo(() => {
    if (form.category && !categoryOptions.includes(form.category)) {
      return [form.category, ...categoryOptions]
    }
    return categoryOptions
  }, [form.category])

  const availableUnitOptions = useMemo(() => {
    if (form.unit && !unitOptions.some((option) => option.value === form.unit)) {
      return [{ value: form.unit, label: form.unit }, ...unitOptions]
    }
    return unitOptions
  }, [form.unit])

  const availableProvinceOptions = useMemo(() => {
    if (form.province && !provinceOptions.includes(form.province)) {
      return [form.province, ...provinceOptions]
    }
    return provinceOptions
  }, [form.province])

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

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return items.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.province.toLowerCase().includes(query) ||
        item.district.toLowerCase().includes(query)

      const matchesStatus = statusFilter === 'all' || item.status.toLowerCase() === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [items, searchTerm, statusFilter])

  function openCreateForm() {
    setEditingItem(null)
    setForm(initialForm)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  function openEditForm(item) {
    setEditingItem(item)
    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      price_per_unit: String(item.price),
      location: item.location,
      province: item.province,
      district: item.district,
      description: item.description,
    })
    setError('')
    setMessage('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingItem(null)
    setForm(initialForm)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      if (editingItem) {
        await produce.update(editingItem.id, form)
        setMessage('Produce listing updated successfully.')
      } else {
        await produce.create(form)
        setMessage('Produce listing added successfully.')
      }

      closeForm()
      await loadProduce()
    } catch (err) {
      setError(err.message || 'Could not save produce listing.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(`Delete "${item.name}"?`)
    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      await produce.delete(item.id)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      setMessage('Produce listing deleted successfully.')
      if (selectedItem?.id === item.id) setSelectedItem(null)
    } catch (err) {
      setError(err.message || 'Could not delete produce listing.')
    }
  }

  return (
    <div className="reports-container">
      <div className="report-header">
        <div className="report-header-content">
          <h2 className="report-title">My Produce</h2>
          <p className="report-subtitle">All your produce listings are shown here, with working add, edit, delete, and search.</p>
        </div>
        <button type="button" className="btn-checklist" onClick={openCreateForm}>
          <FiPlus />
          Add Produce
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
                placeholder="Search produce by name, category, or location..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status:</label>
            <select className="filter-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="table-footer-left">
          {filteredItems.length > 0 ? `${filteredItems.length} produce listing(s) visible.` : 'No produce listings found.'}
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
            <p>Loading produce...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="orders-empty-state">
            <p>{items.length === 0 ? 'No produce has been added yet.' : 'No produce found for that search.'}</p>
          </div>
        ) : (
          <div className="dashboard-recent-list orders-list">
            {filteredItems.map((item) => (
              <div key={item.id} className="dashboard-recent-item orders-card">
                <div className="dashboard-recent-item-header orders-card-header">
                  <div className="orders-card-title-block">
                    <h3 className="dashboard-recent-item-title">{item.name}</h3>
                    <div className="dashboard-recent-item-meta orders-meta-grid">
                      <span className="dashboard-recent-meta-item">{item.category}</span>
                      <span className="dashboard-recent-meta-item">{item.quantity} {item.unit}</span>
                      <span className="dashboard-recent-meta-item">ZWL {item.price.toLocaleString()}/{item.unit}</span>
                    </div>
                  </div>
                  <span className={`dashboard-recent-badge ${item.status === 'Active' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                    {item.status}
                  </span>
                </div>

                <div className="dashboard-recent-item-meta orders-meta-grid">
                  <span className="dashboard-recent-meta-item">{item.location}</span>
                  <span className="dashboard-recent-meta-item">{item.district || 'District not set'}</span>
                  <span className="dashboard-recent-meta-item">{item.province || 'Province not set'}</span>
                </div>

                {item.description && (
                  <div className="orders-note-box">
                    <strong>Description:</strong> {item.description}
                  </div>
                )}

                <div className="orders-actions">
                  <button className="btn btn-link orders-link-btn" type="button" onClick={() => setSelectedItem(item)}>
                    <FiEye />
                    View
                  </button>
                  <button className="btn btn-secondary orders-action-btn" type="button" onClick={() => openEditForm(item)}>
                    <FiEdit />
                    Edit
                  </button>
                  <button className="btn btn-secondary orders-action-btn orders-action-btn-danger" type="button" onClick={() => handleDelete(item)}>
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
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-dialog orders-modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: '760px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{editingItem ? 'Edit Produce' : 'Add Produce'}</h3>
              <button type="button" className="modal-close-btn" onClick={closeForm} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="orders-details-grid">
                  <label>
                    <strong>Name</strong>
                    <input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Category</strong>
                    <select className="form-control" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
                      <option value="">Select category</option>
                      {availableCategoryOptions.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <strong>Quantity</strong>
                    <input className="form-control" type="number" min="0" step="0.01" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Unit</strong>
                    <select className="form-control" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} required>
                      {availableUnitOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <strong>Price per Unit</strong>
                    <input className="form-control" type="number" min="0" step="0.01" value={form.price_per_unit} onChange={(event) => setForm({ ...form, price_per_unit: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Location</strong>
                    <input className="form-control" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required />
                  </label>
                  <label>
                    <strong>Province</strong>
                    <select className="form-control" value={form.province} onChange={(event) => setForm({ ...form, province: event.target.value })} required>
                      <option value="">Select province</option>
                      {availableProvinceOptions.map((province) => (
                        <option key={province} value={province}>
                          {province}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <strong>District</strong>
                    <input className="form-control" value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} required />
                  </label>
                  <label className="orders-detail-span">
                    <strong>Description</strong>
                    <textarea className="form-control" rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })}></textarea>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="modal-btn modal-btn-cancel" onClick={closeForm}>Cancel</button>
                <button type="submit" className="modal-btn modal-btn-confirm" disabled={saving}>
                  {saving ? 'Saving...' : editingItem ? 'Update Produce' : 'Add Produce'}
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
              <h3 className="modal-title">Produce Details</h3>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedItem(null)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="orders-details-grid">
                <div><strong>Name:</strong> {selectedItem.name}</div>
                <div><strong>Category:</strong> {selectedItem.category}</div>
                <div><strong>Quantity:</strong> {selectedItem.quantity} {selectedItem.unit}</div>
                <div><strong>Price:</strong> ZWL {selectedItem.price.toLocaleString()}/{selectedItem.unit}</div>
                <div><strong>Location:</strong> {selectedItem.location}</div>
                <div><strong>Province:</strong> {selectedItem.province}</div>
                <div><strong>District:</strong> {selectedItem.district}</div>
                <div><strong>Status:</strong> {selectedItem.status}</div>
                <div className="orders-detail-span"><strong>Description:</strong> {selectedItem.description || 'No description provided.'}</div>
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
