import { fmt, time } from '../lib/format'

export interface ChartPoint {
  time: number
  ms: number
  slow?: boolean
}

export function LineChart({
  points = [],
  valueKey = 'ms',
  threshold = 50,
  color = '#55ff55',
  height = 220,
  unit = 'ms',
}: {
  points?: ChartPoint[]
  valueKey?: keyof ChartPoint
  threshold?: number
  color?: string
  height?: number
  unit?: string
}) {
  const data = points.slice(-300)
  const values = data.map(point => Number(point[valueKey] || 0))
  const max = Math.max(threshold * 1.5, 10, ...values) * 1.08
  const width = 800
  const path = data.map((point, index) => `${index ? 'L' : 'M'} ${data.length === 1 ? width / 2 : index * width / (data.length - 1)} ${180 - Number(point[valueKey] || 0) / max * 160}`).join(' ')
  const area = data.length ? `${path} L ${width} 180 L 0 180 Z` : ''
  const y = 180 - threshold / max * 160
  const gradientId = `fill-${color.replace('#', '')}`
  return <div className="chart" style={{ height }}>
    <svg viewBox="0 0 800 210" preserveAspectRatio="none" role="img" aria-label="性能时间序列">
      <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".3"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      {[20, 60, 100, 140, 180].map(line => <line key={line} x1="0" x2="800" y1={line} y2={line} className="gridline" />)}
      {threshold > 0 && <><line x1="0" x2="800" y1={y} y2={y} className="threshold"/><text x="790" y={Math.max(12, y - 5)} textAnchor="end" className="axis-label">阈值 {threshold} ms</text></>}
      {data.length ? <><path d={area} fill={`url(#${gradientId})`} /><path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke"/></> : <text x="400" y="105" textAnchor="middle" className="empty-chart">等待游戏数据…</text>}
    </svg>
    <div className="chart-axis"><span>{data.length ? time(data[0].time) : ''}</span><span>{data.length ? '最新 ' + fmt(values.at(-1)) + ' ' + unit : ''}</span></div>
  </div>
}
