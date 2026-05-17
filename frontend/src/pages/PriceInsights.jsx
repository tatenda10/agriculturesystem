import { useEffect, useMemo, useState } from 'react'
import { FiActivity, FiArrowDownRight, FiArrowRight, FiArrowUpRight, FiBarChart2, FiClock, FiTrendingUp } from 'react-icons/fi'
import { priceInsights, produce } from '../api/client'
import { buildPolylinePoints } from '../utils/charts'
import { normalizePriceInsight, normalizeProduce, toArray } from '../utils/marketplace'

function TrendDirectionIcon({ trend }) {
  if (trend === 'up') return <FiArrowUpRight />
  if (trend === 'down') return <FiArrowDownRight />
  return <FiArrowRight />
}

function TrendChart({ points }) {
  if (!points.length) {
    return <div className="price-insights-empty-chart">No trend data available for this selection.</div>
  }

  const values = points.map((point) => Number(point.price || 0))
  const polyline = buildPolylinePoints(values, 720, 240, 24)
  const pointPairs = polyline.split(' ')
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const average = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
  const forecastStartIndex = points.findIndex((point) => point.is_forecast)
  const historicalPolyline = forecastStartIndex > 0 ? pointPairs.slice(0, forecastStartIndex).join(' ') : polyline
  const forecastPolyline = forecastStartIndex > -1 ? pointPairs.slice(Math.max(forecastStartIndex - 1, 0)).join(' ') : ''

  return (
    <div className="price-insights-chart-shell">
      <div className="price-insights-chart-meta">
        <div>
          <span className="price-insights-chart-label">Average price</span>
          <strong>ZWL {average.toLocaleString()}</strong>
        </div>
        <div>
          <span className="price-insights-chart-label">Range</span>
          <strong>ZWL {min.toLocaleString()} - {max.toLocaleString()}</strong>
        </div>
      </div>
      <svg viewBox="0 0 720 260" width="100%" height="260" aria-hidden="true">
        <defs>
          <linearGradient id="trendStroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2d5016" />
            <stop offset="100%" stopColor="#4a7c23" />
          </linearGradient>
        </defs>
        <line x1="24" y1="224" x2="696" y2="224" stroke="#d9e2d3" strokeWidth="2" />
        <polyline
          points={historicalPolyline}
          fill="none"
          stroke="url(#trendStroke)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {forecastPolyline && (
          <polyline
            points={forecastPolyline}
            fill="none"
            stroke="#c47f11"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="10 8"
          />
        )}
        {points.map((point, index) => {
          const x = 24 + index * ((720 - 48) / Math.max(points.length - 1, 1))
          return (
            <g key={point.date || index}>
              <circle
                cx={x}
                cy={pointPairs[index]?.split(',')[1] || 0}
                r="5"
                fill={point.is_forecast ? '#c47f11' : '#2d5016'}
              />
              <text x={x} y="248" fontSize="11" textAnchor="middle" fill="#647067">
                {new Date(point.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function PriceInsights() {
  const [insights, setInsights] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [trends, setTrends] = useState({})
  const [supportedProvinces, setSupportedProvinces] = useState([])
  const [produceOptions, setProduceOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedProduce, setSelectedProduce] = useState('all')
  const [selectedProvince, setSelectedProvince] = useState('all')
  const [timeRange, setTimeRange] = useState('30days')
  const [forecastDays, setForecastDays] = useState('7')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadStaticData() {
      try {
        const [metaData, produceData] = await Promise.all([
          priceInsights.evaluation(),
          produce.list(),
        ])

        setSupportedProvinces(toArray(metaData?.supported_provinces))
        setProduceOptions(toArray(produceData).map(normalizeProduce))
      } catch (err) {
        setError(err.message || 'Failed to load price insights.')
      }
    }

    loadStaticData()
  }, [])

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      setError('')

      try {
        const priceFilters = {
          ...(selectedProduce === 'all' ? {} : { produce: selectedProduce }),
          ...(selectedProvince === 'all' ? {} : { province: selectedProvince }),
        }
        const [insightData, recommendationData, trendData] = await Promise.all([
          priceInsights.list(priceFilters),
          priceInsights.recommendations(priceFilters),
          priceInsights.marketTrends({
            produce: selectedProduce,
            province: selectedProvince,
            time_range: timeRange,
            forecast_days: forecastDays,
          }),
        ])

        setInsights(toArray(insightData).map(normalizePriceInsight))
        setRecommendations(toArray(recommendationData))
        setTrends(trendData.trends || {})
      } catch (err) {
        setError(err.message || 'Failed to load price insights.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [selectedProduce, selectedProvince, timeRange, forecastDays])

  const availableProduce = useMemo(() => {
    const names = new Set(produceOptions.map((item) => item.name))
    Object.keys(trends).forEach((name) => names.add(name))
    insights.forEach((item) => names.add(item.produceName))
    return ['all', ...Array.from(names)]
  }, [produceOptions, trends, insights])

  const availableRegions = useMemo(() => ['all', ...supportedProvinces], [supportedProvinces])

  const displayedInsights = useMemo(() => {
    const filtered = insights.filter((item) => selectedProduce === 'all' || item.produceName === selectedProduce)
    if (filtered.length) return filtered

    return Object.entries(trends)
      .filter(([name]) => selectedProduce === 'all' || name === selectedProduce)
      .map(([name, series], index) => {
        const prices = series.map((point) => Number(point.price || 0))
        const currentPrice = prices[prices.length - 1] || 0
        const firstPrice = prices[0] || currentPrice
        const change = firstPrice ? (((currentPrice - firstPrice) / firstPrice) * 100).toFixed(1) : 0

        return {
          id: `trend-${index}`,
          produceName: name,
          currentPrice,
          suggestedPrice: Math.round(currentPrice * 1.05),
          priceChangePercentage: Number(change),
          trend: currentPrice > firstPrice ? 'up' : currentPrice < firstPrice ? 'down' : 'stable',
          confidenceScore: 78,
          marketDemand: 'medium',
          supplyLevel: 'medium',
          priceRange: {
            min: Math.min(...prices, 0),
            max: Math.max(...prices, 0),
            average: prices.length ? Math.round(prices.reduce((sum, value) => sum + value, 0) / prices.length) : 0,
          },
        }
      })
  }, [insights, trends, selectedProduce])

  const selectedTrendSeries = useMemo(() => {
    if (selectedProduce !== 'all') return trends[selectedProduce] || []
    const firstAvailable = Object.keys(trends)[0]
    return firstAvailable ? trends[firstAvailable] : []
  }, [selectedProduce, trends])

  const overview = useMemo(() => {
    const totalProduce = displayedInsights.length
    const averageSuggested = totalProduce
      ? Math.round(displayedInsights.reduce((sum, item) => sum + item.suggestedPrice, 0) / totalProduce)
      : 0
    const highConfidence = displayedInsights.filter((item) => item.confidenceScore >= 75).length
    const upward = displayedInsights.filter((item) => item.trend === 'up').length

    return { totalProduce, averageSuggested, highConfidence, upward }
  }, [displayedInsights])

  if (loading) {
    return (
      <div className="price-insights-shell">
        <div className="card">
          <p>Loading price insights...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="price-insights-shell">
      <div className="price-insights-hero">
        <div className="price-insights-hero-copy">
          <p className="price-insights-eyebrow">Market Intelligence</p>
          <h1 className="price-insights-title">Price Insights</h1>
          <p className="price-insights-subtitle">
            Track live price direction, compare suggested prices with current market signals, and use the suggestion feed to decide what to sell next.
          </p>
        </div>

        <div className="price-insights-filter-card">
          <div className="price-insights-filter-grid">
            <label className="price-insights-filter-field">
              <span>Produce</span>
              <select value={selectedProduce} onChange={(event) => setSelectedProduce(event.target.value)}>
                {availableProduce.map((name) => (
                  <option key={name} value={name}>
                    {name === 'all' ? 'All Produce' : name}
                  </option>
                ))}
              </select>
            </label>
            <label className="price-insights-filter-field">
              <span>Region</span>
              <select value={selectedProvince} onChange={(event) => setSelectedProvince(event.target.value)}>
                {availableRegions.map((name) => (
                  <option key={name} value={name}>
                    {name === 'all' ? 'All Dataset Regions' : name}
                  </option>
                ))}
              </select>
            </label>
            <label className="price-insights-filter-field">
              <span>Time Range</span>
              <select value={timeRange} onChange={(event) => setTimeRange(event.target.value)}>
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
                <option value="90days">Last 90 Days</option>
                <option value="1year">Last Year</option>
              </select>
            </label>
            <label className="price-insights-filter-field">
              <span>Forecast Horizon</span>
              <select value={forecastDays} onChange={(event) => setForecastDays(event.target.value)}>
                <option value="0">No forecast</option>
                <option value="3">Next 3 days</option>
                <option value="7">Next 7 days</option>
                <option value="14">Next 14 days</option>
                <option value="21">Next 21 days</option>
              </select>
            </label>
          </div>
          {availableRegions.length > 1 && (
            <p className="price-insights-subtitle" style={{ marginTop: '1rem', fontSize: '0.95rem' }}>
              Dataset regions: {availableRegions.filter((name) => name !== 'all').join(', ')}
            </p>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="price-insights-overview-grid">
        <article className="price-insights-overview-card">
          <div className="price-insights-overview-icon"><FiBarChart2 /></div>
          <div>
            <span>Tracked Produce</span>
            <strong>{overview.totalProduce}</strong>
          </div>
        </article>
        <article className="price-insights-overview-card">
          <div className="price-insights-overview-icon"><FiTrendingUp /></div>
          <div>
            <span>Average Suggested Price</span>
            <strong>ZWL {overview.averageSuggested.toLocaleString()}</strong>
          </div>
        </article>
        <article className="price-insights-overview-card">
          <div className="price-insights-overview-icon"><FiActivity /></div>
          <div>
            <span>High Confidence Signals</span>
            <strong>{overview.highConfidence}</strong>
          </div>
        </article>
        <article className="price-insights-overview-card">
          <div className="price-insights-overview-icon"><FiClock /></div>
          <div>
            <span>Upward Trends</span>
            <strong>{overview.upward}</strong>
          </div>
        </article>
      </section>

      <div className="price-insights-main-grid">
        <section className="price-insights-recommendations-panel">
          <div className="price-insights-section-header">
            <div>
              <h2>Suggested Actions</h2>
              <p>Actionable suggestions based on current market movement.</p>
            </div>
          </div>

          <div className="price-insights-recommendation-list">
            {recommendations.length === 0 ? (
              <div className="price-insights-empty-state">No suggestions available yet.</div>
            ) : (
              recommendations.map((recommendation, index) => (
                <article key={`${recommendation.title}-${index}`} className="price-insights-recommendation-card">
                  <div className="price-insights-recommendation-topline">
                    <h3>{recommendation.title}</h3>
                    <span className={`price-insights-priority-pill ${recommendation.priority}`}>
                      {recommendation.priority}
                    </span>
                  </div>
                  <p className="price-insights-recommendation-copy">{recommendation.description}</p>
                  <div className="price-insights-recommendation-callout">
                    <strong>Recommended Action:</strong>
                    <span>{recommendation.action}</span>
                  </div>
                  <div className="price-insights-recommendation-gain">
                    Potential Gain: {recommendation.potential_gain}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="price-insights-metrics-panel">
          <div className="price-insights-section-header">
            <div>
              <h2>Insight Cards</h2>
              <p>Current price positioning for each visible produce line.</p>
            </div>
          </div>

          <div className="price-insights-metric-grid">
            {displayedInsights.length === 0 ? (
              <div className="price-insights-empty-state">No insights available for this filter.</div>
            ) : (
              displayedInsights.map((insight) => (
                <article key={insight.id} className="price-insights-metric-card">
                  <div className="price-insights-metric-header">
                    <div>
                      <span className="price-insights-card-label">{insight.produceName}</span>
                      <strong>ZWL {insight.suggestedPrice.toLocaleString()}</strong>
                    </div>
                    <span className={`price-insights-trend-pill ${insight.trend}`}>
                      <TrendDirectionIcon trend={insight.trend} />
                      {insight.trend}
                    </span>
                  </div>
                  <p className={`price-insights-change ${insight.trend}`}>
                    {insight.priceChangePercentage}% vs baseline
                  </p>
                  <div className="price-insights-metric-list">
                    <span>Current: ZWL {insight.currentPrice.toLocaleString()}</span>
                    <span>Range: ZWL {insight.priceRange.min.toLocaleString()} - {insight.priceRange.max.toLocaleString()}</span>
                    <span>Confidence: {insight.confidenceScore}%</span>
                    <span>Demand: {insight.marketDemand}</span>
                    <span>Supply: {insight.supplyLevel}</span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="price-insights-chart-panel">
        <div className="price-insights-section-header">
          <div>
            <h2>Price Trend</h2>
            <p>
              {selectedProduce === 'all'
                ? 'Showing the first available trend series in the selected range.'
                : `Showing trend movement for ${selectedProduce}${selectedProvince === 'all' ? '' : ` in ${selectedProvince}`}, including projected coming days.`}
            </p>
          </div>
        </div>
        <TrendChart points={selectedTrendSeries} />
      </section>
    </div>
  )
}
