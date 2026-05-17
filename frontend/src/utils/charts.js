export function buildSimpleSeries(values, points = 6) {
  if (!values.length) return []

  const safeValues = values.map((value) => Number(value || 0))
  const chunkSize = Math.max(1, Math.ceil(safeValues.length / points))
  const result = []

  for (let index = 0; index < safeValues.length; index += chunkSize) {
    const chunk = safeValues.slice(index, index + chunkSize)
    const average = chunk.reduce((sum, value) => sum + value, 0) / chunk.length
    result.push(Math.round(average))
  }

  return result.slice(-points)
}

export function buildPolylinePoints(values, width = 320, height = 140, padding = 16) {
  if (!values.length) return ''

  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const range = Math.max(max - min, 1)
  const step = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0

  return values
    .map((value, index) => {
      const x = padding + index * step
      const y = height - padding - ((value - min) / range) * (height - padding * 2)
      return `${x},${y}`
    })
    .join(' ')
}
