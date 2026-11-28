import type { ReactNode } from 'react'
import { Empty } from './Empty'

export interface Column<T> {
  key: string
  label: string
  render?: (row: T) => ReactNode
}

export function DataTable<T>({
  columns,
  rows,
  empty = '暂无数据',
  rowKey,
}: {
  columns: Column<T>[]
  rows: T[]
  empty?: string
  rowKey?: keyof T
}) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>
    {rows.length ? rows.map((row, index) => <tr key={rowKey ? String(row[rowKey]) : index}>{columns.map(column => <td key={column.key}>{column.render ? column.render(row) : String(row[column.key as keyof T] ?? '')}</td>)}</tr>) : <tr><td colSpan={columns.length}><Empty text={empty}/></td></tr>}
  </tbody></table></div>
}
