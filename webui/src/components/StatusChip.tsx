import type { ReactNode } from 'react'
import { McChip } from './mc'

const TONE_CLASS: Record<string, string> = {
  critical: 'mc-chip-danger',
  high: 'mc-chip-danger',
  medium: 'mc-chip-warning',
}

export function StatusChip({ value, children }: { value: string; children?: ReactNode }) {
  return <McChip size="sm" variant="flat" className={TONE_CLASS[value] ?? 'mc-chip-success'}>{children || value}</McChip>
}
