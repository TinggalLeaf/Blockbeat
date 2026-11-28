import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { McCard, McCardBody, McProgress } from './mc'

export type MetricTone = 'green' | 'amber' | 'red'

export function Metric({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'green',
  progress,
}: {
  label: string
  value: ReactNode
  detail?: ReactNode
  icon?: LucideIcon
  tone?: MetricTone
  progress?: number
}) {
  return <McCard className={`metric metric-${tone}`} shadow="none"><McCardBody>
    <div className="metric-label"><span>{label}</span>{Icon && <Icon size={17} />}</div>
    <strong>{value}</strong><small>{detail}</small>
    {progress !== undefined && <McProgress aria-label={label} value={progress} size="sm" color={progress > 85 ? 'danger' : 'success'} className="metric-progress" />}
  </McCardBody></McCard>
}
