import { McChip } from './mc'

export function ModChip({ modId }: { modId: string }) {
  return <McChip size="sm" variant="flat" className="mod-chip">{modId}</McChip>
}
