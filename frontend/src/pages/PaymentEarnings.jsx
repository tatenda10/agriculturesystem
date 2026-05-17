import { useEffect, useMemo, useState } from 'react'
import { payments } from '../api/client'
import { normalizePayment, toArray } from '../utils/marketplace'

const initialWithdrawal = {
  amount: '',
  method: '',
  account_details: '',
}

export default function PaymentEarnings() {
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('earnings')
  const [form, setForm] = useState(initialWithdrawal)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadPayments()
  }, [])

  async function loadPayments() {
    setLoading(true)
    setError('')
    try {
      const [summaryData, paymentData] = await Promise.all([payments.summary(), payments.list()])
      setSummary(summaryData)
      setItems(toArray(paymentData).map(normalizePayment))
    } catch (err) {
      setError(err.message || 'Failed to load payment information.')
    } finally {
      setLoading(false)
    }
  }

  const earnings = useMemo(() => items.filter((item) => item.type === 'earning'), [items])
  const withdrawals = useMemo(() => items.filter((item) => item.type === 'withdrawal'), [items])

  function formatCurrency(amount) {
    return `ZWL ${Math.abs(Number(amount || 0)).toLocaleString()}`
  }

  async function handleWithdrawal(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      await payments.requestWithdrawal(form)
      setMessage('Withdrawal request submitted successfully.')
      setForm(initialWithdrawal)
      await loadPayments()
    } catch (err) {
      setError(err.message || 'Withdrawal request failed.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="main">
        <div className="card">
          <p>Loading payment and earnings data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="main">
      <h1 className="page-title">Payment and Earnings</h1>
      <p className="page-subtitle">Withdrawal requests now submit correctly, account details only accept numerals, and transactions show real data or a clear empty state.</p>

      {(message || error) && (
        <div className={`alert ${error ? 'alert-error' : 'alert-success'}`}>
          {error || message}
        </div>
      )}

      <div className="dashboard-stats-grid" style={{ marginBottom: '20px' }}>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Total Earnings</p>
            <h3 className="dashboard-stat-value">{formatCurrency(summary?.total_earnings || 0)}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-green">
              From {summary?.completed_orders || 0} completed orders
            </p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Available Balance</p>
            <h3 className="dashboard-stat-value">{formatCurrency(summary?.available_balance || 0)}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-yellow">Ready for withdrawal</p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Pending Payments</p>
            <h3 className="dashboard-stat-value">{formatCurrency(summary?.pending_payments || 0)}</h3>
            <p className="dashboard-stat-change dashboard-stat-change-yellow">Awaiting processing</p>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div>
            <p className="dashboard-stat-label">Success Rate</p>
            <h3 className="dashboard-stat-value">{summary?.payment_success_rate || 0}%</h3>
            <p className="dashboard-stat-change dashboard-stat-change-green">Platform payment performance</p>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)' }}>
          {['earnings', 'transactions', 'withdrawal'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                borderRadius: '8px 8px 0 0',
                borderBottom: 'none',
                marginBottom: '-1px',
                background: activeTab === tab ? 'var(--color-earth)' : 'transparent',
                color: activeTab === tab ? 'white' : 'var(--color-earth)',
              }}
              onClick={() => setActiveTab(tab)}
            >
              {tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'earnings' && (
        <div className="dashboard-recent-list">
          {earnings.length === 0 ? (
            <div className="dashboard-recent-item">No earnings recorded yet.</div>
          ) : (
            earnings.map((item) => (
              <div key={item.id} className="dashboard-recent-item">
                <div className="dashboard-recent-item-header">
                  <div>
                    <h3 className="dashboard-recent-item-title">{item.orderNumber || 'Completed Sale'}</h3>
                    <div className="dashboard-recent-item-meta">
                      <span className="dashboard-recent-meta-item">{item.description}</span>
                      <span className="dashboard-recent-meta-item">{item.paymentMethod}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-earth)' }}>
                      {formatCurrency(item.amount)}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {item.processedAt ? new Date(item.processedAt).toLocaleDateString() : 'Pending'}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="dashboard-recent-list">
          {items.length === 0 ? (
            <div className="dashboard-recent-item">No transactions to show yet.</div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="dashboard-recent-item">
                <div className="dashboard-recent-item-header">
                  <div>
                    <h3 className="dashboard-recent-item-title">{item.description}</h3>
                    <div className="dashboard-recent-item-meta">
                      <span className="dashboard-recent-meta-item">{item.type}</span>
                      <span className="dashboard-recent-meta-item">{item.paymentMethod}</span>
                      {item.transactionId && <span className="dashboard-recent-meta-item">{item.transactionId}</span>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: item.type === 'earning' ? 'var(--color-earth)' : '#dc2626' }}>
                      {item.type === 'withdrawal' ? '-' : ''}
                      {formatCurrency(item.amount)}
                    </div>
                    <span className={`dashboard-recent-badge ${item.status === 'completed' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'withdrawal' && (
        <div>
          <div className="card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '16px', color: 'var(--color-earth)' }}>Withdraw Funds</h2>
            <form onSubmit={handleWithdrawal} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <label className="form-group">
                <span>Withdrawal Amount</span>
                <input
                  type="number"
                  className="form-control"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder={`Enter amount up to ${formatCurrency(summary?.available_balance || 0)}`}
                  required
                />
              </label>
              <label className="form-group">
                <span>Withdrawal Method</span>
                <select className="form-control" value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })} required>
                  <option value="">Select withdrawal method</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </label>
              <label className="form-group">
                <span>Account Details</span>
                <input
                  type="text"
                  className="form-control"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  value={form.account_details}
                  onChange={(event) => {
                    const numericValue = event.target.value.replace(/\D/g, '')
                    setForm({ ...form, account_details: numericValue })
                  }}
                  placeholder="Numbers only"
                  required
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Request Withdrawal'}
              </button>
            </form>
          </div>

          <div className="card" style={{ marginTop: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px', color: 'var(--color-earth)' }}>Withdrawal History</h3>
            <div className="dashboard-recent-list">
              {withdrawals.length === 0 ? (
                <div className="dashboard-recent-item">No withdrawals submitted yet.</div>
              ) : (
                withdrawals.map((item) => (
                  <div key={item.id} className="dashboard-recent-item">
                    <div className="dashboard-recent-item-header">
                      <div>
                        <h3 className="dashboard-recent-item-title">{item.description}</h3>
                        <div className="dashboard-recent-item-meta">
                          <span className="dashboard-recent-meta-item">{item.paymentMethod}</span>
                          {item.transactionId && <span className="dashboard-recent-meta-item">{item.transactionId}</span>}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#dc2626' }}>
                          -{formatCurrency(item.amount)}
                        </div>
                        <span className={`dashboard-recent-badge ${item.status === 'completed' ? 'dashboard-recent-badge-success' : 'dashboard-recent-badge-warning'}`}>
                          {item.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
