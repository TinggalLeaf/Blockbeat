import { fmt } from '../lib/format'
import { Empty } from './Empty'

export interface BarRow {
  label?: string
  modId?: string
  category?: string
  percentage?: number
}

export function Bars({
  rows = [],
  nameKey = 'modId',
  valueKey = 'percentage',
  limit = 8,
}: {
  rows?: BarRow[]
  nameKey?: string
  valueKey?: string
  limit?: number
}) {
  const data = rows.slice(0, limit)
  const read = (row: BarRow, key: string): number => Number(row[key as keyof BarRow] as number) || 0
  return <div className="bars">{data.length ? data.map((row, index) => <div className="bar-row" key={row.label || row[nameKey as keyof BarRow] || index}>
    <div><span>{row.label || row[nameKey as keyof BarRow]}</span><b>{fmt(read(row, valueKey))}{valueKey === 'percentage' ? '%' : ''}</b></div>
    <div className="bar-track"><i style={{ width: `${Math.min(100, read(row, valueKey))}%` }} /></div>
  </div>) : <Empty text="开始采样后显示分类占比" />}</div>
}
