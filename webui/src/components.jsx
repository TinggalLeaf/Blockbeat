import React from 'react'
import { Card, CardBody, Chip, Progress } from '@heroui/react'

export const fmt = (value, digits = 1) => Number(value || 0).toFixed(digits)
export const bytes = value => Number(value || 0) >= 1073741824 ? fmt(value / 1073741824, 2) + ' GiB' : fmt(value / 1048576, 0) + ' MiB'
export const time = value => value ? new Date(value).toLocaleTimeString('zh-CN', { hour12: false }) : '—'

export function Metric({ label, value, detail, icon: Icon, tone = 'green', progress }) {
  return <Card className={`metric metric-${tone}`} shadow="none"><CardBody>
    <div className="metric-label"><span>{label}</span>{Icon && <Icon size={17} />}</div>
    <strong>{value}</strong><small>{detail}</small>
    {progress !== undefined && <Progress aria-label={label} value={progress} size="sm" color={progress > 85 ? 'danger' : 'success'} className="metric-progress" />}
  </CardBody></Card>
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return <Card className={`panel ${className}`} shadow="none"><CardBody>
    <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}
  </CardBody></Card>
}

export function LineChart({ points = [], valueKey = 'ms', threshold = 50, color = '#69db7c', height = 220, unit = 'ms' }) {
  const data = points.slice(-300)
  const values = data.map(p => Number(p[valueKey] || 0))
  const max = Math.max(threshold * 1.5, 10, ...values) * 1.08
  const width = 800
  const path = data.map((p, i) => `${i ? 'L' : 'M'} ${data.length === 1 ? width / 2 : i * width / (data.length - 1)} ${180 - Number(p[valueKey] || 0) / max * 160}`).join(' ')
  const area = data.length ? `${path} L ${width} 180 L 0 180 Z` : ''
  const y = 180 - threshold / max * 160
  return <div className="chart" style={{ height }}>
    <svg viewBox="0 0 800 210" preserveAspectRatio="none" role="img" aria-label="性能时间序列">
      <defs><linearGradient id={`fill-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".3"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      {[20, 60, 100, 140, 180].map(line => <line key={line} x1="0" x2="800" y1={line} y2={line} className="gridline" />)}
      {threshold > 0 && <><line x1="0" x2="800" y1={y} y2={y} className="threshold"/><text x="790" y={Math.max(12, y - 5)} textAnchor="end" className="axis-label">阈值 {threshold} ms</text></>}
      {data.length ? <><path d={area} fill={`url(#fill-${color.replace('#', '')})`} /><path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke"/></> : <text x="400" y="105" textAnchor="middle" className="empty-chart">等待游戏数据…</text>}
    </svg>
    <div className="chart-axis"><span>{data.length ? time(data[0].time) : ''}</span><span>{data.length ? '最新 ' + fmt(values.at(-1)) + ' ' + unit : ''}</span></div>
  </div>
}

export function Bars({ rows = [], nameKey = 'modId', valueKey = 'percentage', limit = 8 }) {
  const data = rows.slice(0, limit)
  return <div className="bars">{data.length ? data.map((row, i) => <div className="bar-row" key={row[nameKey] || i}>
    <div><span>{row.label || row[nameKey]}</span><b>{fmt(row[valueKey])}{valueKey === 'percentage' ? '%' : ''}</b></div>
    <div className="bar-track"><i style={{ width: `${Math.min(100, row[valueKey] || 0)}%` }} /></div>
  </div>) : <Empty text="开始采样后显示分类占比" />}</div>
}

export function DataTable({ columns, rows, empty = '暂无数据', rowKey }) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(col => <th key={col.key}>{col.label}</th>)}</tr></thead><tbody>
    {rows.length ? rows.map((row, i) => <tr key={rowKey ? row[rowKey] : i}>{columns.map(col => <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>)}</tr>) : <tr><td colSpan={columns.length}><Empty text={empty}/></td></tr>}
  </tbody></table></div>
}

export function Empty({ text }) { return <div className="empty">{text}</div> }
export function StatusChip({ value, children }) { return <Chip size="sm" variant="flat" color={value === 'critical' || value === 'high' ? 'danger' : value === 'medium' ? 'warning' : 'success'}>{children || value}</Chip> }
