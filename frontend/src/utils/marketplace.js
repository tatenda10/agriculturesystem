export function toArray(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.results)) return payload.results
  return []
}

export function formatPersonName(person = {}) {
  return (
    person.display_name ||
    person.name ||
    [person.first_name, person.last_name].filter(Boolean).join(' ').trim() ||
    person.email ||
    person.phone ||
    'Unknown user'
  )
}

export function normalizeProduce(item) {
  return {
    id: item.id,
    name: item.name || 'Unnamed produce',
    category: item.category || 'Other',
    quantity: Number(item.quantity || 0),
    unit: item.unit || 'kg',
    price: Number(item.price_per_unit ?? item.price ?? 0),
    location: item.location || '',
    province: item.province || '',
    district: item.district || '',
    description: item.description || '',
    status: item.is_available === false ? 'Inactive' : 'Active',
    createdAt: item.created_at || item.createdAt || null,
    farmerName: item.farmer_name || '',
    farmerEmail: item.farmer_email || '',
    farmerPhone: item.farmer_phone || '',
  }
}

export function normalizeOrder(item, currentUserRole = 'farmer') {
  const buyer = {
    id: item.buyer,
    name: item.buyer_name,
    email: item.buyer_email,
    phone: item.buyer_phone,
  }
  const seller = {
    id: item.seller,
    name: item.seller_name,
    email: item.seller_email,
    phone: item.seller_phone,
  }
  const counterparty = currentUserRole === 'farmer' ? buyer : seller

  return {
    id: item.id,
    orderNumber: item.order_number || `ORD-${item.id}`,
    produceId: item.produce,
    produceName: item.produce_name || 'Produce',
    produceUnit: item.produce_unit || 'kg',
    quantity: Number(item.quantity || 0),
    unitPrice: Number(item.unit_price || 0),
    totalAmount: Number(item.total_amount || 0),
    status: item.status || 'pending',
    paymentStatus: item.payment_status || 'pending',
    deliveryAddress: item.delivery_address || '',
    deliveryDate: item.delivery_date || null,
    notes: item.notes || '',
    createdAt: item.created_at || null,
    buyer,
    seller,
    counterparty,
  }
}

export function normalizePayment(item) {
  return {
    id: item.id,
    type: item.type || 'earning',
    status: item.status || 'pending',
    amount: Number(item.amount || 0),
    description: item.description || 'Transaction',
    paymentMethod: item.payment_method || 'N/A',
    transactionId: item.transaction_id || '',
    orderNumber: item.order_number || '',
    createdAt: item.created_at || null,
    processedAt: item.processed_at || null,
  }
}

export function normalizeDelivery(item) {
  return {
    id: item.id,
    orderId: item.order,
    orderNumber: item.order_number || '',
    customerName: item.buyer_name || '',
    produce: item.produce_name || '',
    quantity: Number(item.quantity || 0),
    unit: item.unit || 'kg',
    pickupLocation: item.pickup_location || '',
    dropoffLocation: item.dropoff_location || '',
    driverName: item.driver_name || '',
    driverPhone: item.driver_phone || '',
    status: item.status || 'scheduled',
    deliveryDate: item.scheduled_date || null,
    deliveredDate: item.delivered_date || null,
    notes: item.notes || '',
    createdAt: item.created_at || null,
  }
}

export function normalizePriceInsight(item) {
  return {
    id: item.id,
    produceName: item.produce_name || item.produce || 'Produce',
    currentPrice: Number(item.current_price || item.currentPrice || 0),
    suggestedPrice: Number(item.suggested_price || item.suggestedPrice || 0),
    priceChangePercentage: Number(item.price_change_percentage || item.priceChange || 0),
    trend: item.trend || 'stable',
    confidenceScore: Number(item.confidence_score || item.confidence || 0),
    marketDemand: item.market_demand || item.marketDemand || 'medium',
    supplyLevel: item.supply_level || item.supplyLevel || 'medium',
    factors: Array.isArray(item.factors) ? item.factors : [],
    priceRange: {
      min: Number(item.price_range_min || item.priceRange?.min || 0),
      max: Number(item.price_range_max || item.priceRange?.max || 0),
      average: Number(item.price_range_avg || item.priceRange?.average || 0),
    },
    lastUpdated: item.last_updated || item.lastUpdated || null,
  }
}
