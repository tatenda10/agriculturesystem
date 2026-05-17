const BASE = 'https://kelly.server.bnv.co.zw'

function getToken() {
  return localStorage.getItem('access')
}

function getHeaders(includeAuth = true) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (includeAuth && token) headers['Authorization'] = `Bearer ${token}`
  return headers
}

function getFirstErrorMessage(data) {
  if (!data || typeof data !== 'object') return null
  if (typeof data.detail === 'string') return data.detail
  if (typeof data.message === 'string') return data.message
  if (typeof data.error === 'string') return data.error

  const commonKeys = ['non_field_errors', 'password', 'email', 'role', 'produce', 'quantity', 'delivery_date', 'delivery_address']
  for (const key of commonKeys) {
    const value = data[key]
    if (Array.isArray(value) && value[0]) return String(value[0])
    if (typeof value === 'string') return value
  }

  for (const value of Object.values(data)) {
    if (Array.isArray(value) && value[0]) return String(value[0])
    if (typeof value === 'string') return value
  }

  return null
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem('refresh')
  if (!refresh) return null

  const res = await fetch(`${BASE}/api/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })

  if (!res.ok) {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    return null
  }

  const data = await res.json()
  if (data.access) localStorage.setItem('access', data.access)
  if (data.refresh) localStorage.setItem('refresh', data.refresh)
  return data.access
}

export async function api(method, path, body = null, retried = false) {
  const url = path.startsWith('http') ? path : `${BASE}${path}`
  const opts = { method, headers: getHeaders() }
  if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(url, opts)

  if (res.status === 401 && !retried && localStorage.getItem('refresh')) {
    const access = await refreshAccessToken()
    if (access) {
      return api(method, path, body, true)
    }
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(getFirstErrorMessage(data) || 'Request failed')
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const auth = {
  register(payload) {
    return api('POST', '/api/auth/register/', payload)
  },
  login(payload) {
    return api('POST', '/api/auth/login/', payload)
  },
  refreshToken() {
    const refresh = localStorage.getItem('refresh')
    if (!refresh) throw new Error('No refresh token')
    return api('POST', '/api/auth/token/refresh/', { refresh })
  },
  me() {
    return api('GET', '/api/auth/me/')
  },
  updateProfile(payload) {
    return api('PATCH', '/api/auth/profile/', payload)
  },
}

// Marketplace API endpoints
export const orders = {
  list() {
    return api('GET', '/api/orders/')
  },
  create(payload) {
    return api('POST', '/api/orders/', payload)
  },
  updateStatus(id, status) {
    return api('PATCH', `/api/orders/${id}/update_status/`, typeof status === 'string' ? { status } : status)
  },
  get(id) {
    return api('GET', `/api/orders/${id}/`)
  }
}

export const messages = {
  list() {
    return api('GET', '/api/messages/')
  },
  conversations() {
    return api('GET', '/api/messages/conversations/')
  },
  contacts(query = '') {
    const queryString = new URLSearchParams(query ? { q: query } : {}).toString()
    return api('GET', `/api/messages/contacts/${queryString ? `?${queryString}` : ''}`)
  },
  send(payload) {
    return api('POST', '/api/messages/send_message/', payload)
  },
  markAsRead(id) {
    return api('PATCH', `/api/messages/${id}/`, { is_read: true })
  }
}

export const payments = {
  list() {
    return api('GET', '/api/payments/')
  },
  summary() {
    return api('GET', '/api/payments/summary/')
  },
  requestWithdrawal(payload) {
    return api('POST', '/api/payments/request_withdrawal/', payload)
  }
}

export const deliveries = {
  list() {
    return api('GET', '/api/deliveries/')
  },
  create(payload) {
    return api('POST', '/api/deliveries/', payload)
  },
  update(id, payload) {
    return api('PATCH', `/api/deliveries/${id}/`, payload)
  },
  delete(id) {
    return api('DELETE', `/api/deliveries/${id}/`)
  }
}

export const priceInsights = {
  list(params = {}) {
    const queryString = new URLSearchParams(params).toString()
    return api('GET', `/api/price-insights/${queryString ? `?${queryString}` : ''}`)
  },
  recommendations(params = {}) {
    const queryString = new URLSearchParams(params).toString()
    return api('GET', `/api/price-insights/recommendations/${queryString ? `?${queryString}` : ''}`)
  },
  evaluation() {
    return api('GET', '/api/price-insights/evaluation/')
  },
  marketTrends(params = {}) {
    const queryString = new URLSearchParams(params).toString()
    return api('GET', `/api/price-insights/market_trends/${queryString ? `?${queryString}` : ''}`)
  }
}

export const produce = {
  list() {
    return api('GET', '/api/produce/')
  },
  create(payload) {
    return api('POST', '/api/produce/', payload)
  },
  update(id, payload) {
    return api('PATCH', `/api/produce/${id}/`, payload)
  },
  delete(id) {
    return api('DELETE', `/api/produce/${id}/`)
  }
}
