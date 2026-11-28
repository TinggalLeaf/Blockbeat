import type { ReactNode } from 'react'
import { McCard, McCardBody } from './mc'

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return <McCard className={`panel ${className}`} shadow="none"><McCardBody>
    <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}
  </McCardBody></McCard>
}
