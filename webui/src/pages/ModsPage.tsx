import { useState } from 'react'
import { McChip, McInput } from '../components/mc'
import { Bug, Search } from 'lucide-react'
import { Bars, DataTable, ModChip, Panel } from '../components'
import { fmt } from '../lib/format'
import type { Snapshot } from '../types'

export function ModsPage({ data }: { data: Snapshot }) {
  const [query, setQuery] = useState('')
  const keyword = query.trim().toLowerCase()
  const hotspots = data.sampler.hotspots.filter(row => !keyword || `${row.modId} ${row.method}`.toLowerCase().includes(keyword))
  const installed = data.mods.filter(mod => !keyword || `${mod.modId} ${mod.displayName}`.toLowerCase().includes(keyword))
  return <div className="page-grid">
    <div className="toolbar span-two">
      <McInput aria-label="搜索 Mod 或方法" placeholder="搜索 Mod ID、名称或调用方法…" value={query} onValueChange={setQuery} startContent={<Search size={17}/>} isClearable variant="bordered"/>
      <span>{data.sampler.samples.toLocaleString()} 个栈样本 · {data.sampler.threads.join(' / ') || '等待线程'}</span>
    </div>
    <Panel title="Mod 性能归因" subtitle="覆盖所有已加载 Mod；按类所在 JAR 自动识别来源">
      <Bars rows={data.sampler.mods} limit={12}/>
    </Panel>
    <Panel title="分析口径" subtitle="避免把相关性误判为精确耗时">
      <div className="explain"><Bug/><p>“自身”只统计第一个非 JDK 栈帧；“累计”包含其子调用。采样频率与窗口会影响估算，请结合 JFR 与卡顿现场交叉验证。</p></div>
    </Panel>
    <Panel title="全量方法热点" subtitle={`筛选后 ${hotspots.length} 条，显示前 100 条`} className="span-two">
      <DataTable
        rows={hotspots.slice(0, 100)}
        columns={[
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'threadName', label: '线程' },
          { key: 'category', label: '类别' },
          { key: 'method', label: '方法', render: row => <code>{row.method}</code> },
          { key: 'selfMillis', label: '自身估算', render: row => fmt(row.selfMillis, 0) + ' ms' },
          { key: 'percentage', label: '累计占比', render: row => fmt(row.percentage) + '%' },
        ]}
        empty="持续采样正在等待主线程活动"
      />
    </Panel>
    <Panel title="已安装 Mod" subtitle={`${installed.length} / ${data.mods.length} 个`} className="span-two">
      <div className="installed-mods">{installed.map(mod => <div key={mod.modId}>
        <div><b>{mod.displayName}</b><code>{mod.modId}</code></div>
        <McChip size="sm" variant="flat">{mod.version}</McChip>
      </div>)}</div>
    </Panel>
  </div>
}
