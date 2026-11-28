import { McButton, McChip } from '../components/mc'
import { ChartNoAxesCombined, MemoryStick, TriangleAlert, Zap } from 'lucide-react'
import { Bars, DataTable, LineChart, Metric, ModChip, Panel, StatusChip } from '../components'
import type { PageId } from '../config/nav'
import { bytes, fmt } from '../lib/format'
import type { Snapshot } from '../types'

export function OverviewPage({ data, onNavigate }: { data: Snapshot; onNavigate: (page: PageId) => void }) {
  const { ticks, frames, jvm, sampler } = data
  return <div className="page-grid overview-grid">
    <section className="metrics four">
      <Metric label="逻辑 TPS" value={data.serverRunning ? fmt(ticks.rate) : '—'} detail={`MSPT ${fmt(ticks.averageMs)} · P95 ${fmt(ticks.p95Ms)}`} icon={Zap}/>
      <Metric label="渲染 FPS" value={frames.points.length ? fmt(frames.rate) : '—'} detail={`帧 ${fmt(frames.averageMs)} ms · P99 ${fmt(frames.p99Ms)}`} icon={ChartNoAxesCombined}/>
      <Metric label="堆内存" value={bytes(jvm.heapUsed)} detail={`上限 ${bytes(jvm.heapMax)} · GC ${jvm.recentGcMs} ms/s`} icon={MemoryStick} progress={jvm.heapUsed / jvm.heapMax * 100}/>
      <Metric label="卡顿事件" value={data.incidents.retained} detail={`累计 ${data.incidents.total} · 严重 ${data.incidents.critical}`} icon={TriangleAlert} tone={data.incidents.critical ? 'red' : 'amber'}/>
    </section>
    <Panel title="服务端 Tick 脉搏" subtitle="目标 20 TPS / 50 ms · 观察 P95 与突发峰值" action={<McChip size="sm" variant="flat">{ticks.points.length} 样本</McChip>}>
      <LineChart points={ticks.points} threshold={data.settings.slowTickMillis}/>
    </Panel>
    <Panel title="客户端帧循环" subtitle="帧间隔包含渲染、客户端逻辑与等待">
      <LineChart points={frames.points} threshold={data.settings.slowFrameMillis} color="#55ffff"/>
    </Panel>
    <Panel title="实时工作负载" subtitle="按当前栈顶业务帧分类，属于采样估算">
      <Bars rows={sampler.categories}/>
    </Panel>
    <Panel title="智能诊断" subtitle="基于当前阈值与历史窗口">
      <div className="diagnostics">{data.diagnostics.map((item, index) => <div key={index} className={item.severity}>
        <StatusChip value={item.severity}>{item.severity === 'good' ? '正常' : item.severity === 'high' ? '高' : '注意'}</StatusChip>
        <div><b>{item.title}</b><p>{item.detail}</p></div>
      </div>)}</div>
      <McButton size="sm" variant="flat" onPress={() => onNavigate('incidents')}>查看根因证据 →</McButton>
    </Panel>
    <Panel title="最活跃 Mod" subtitle="按栈顶自身样本占比排序" className="span-two">
      <DataTable
        rows={sampler.mods.slice(0, 8)}
        columns={[
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'percentage', label: '自身占比', render: row => fmt(row.percentage) + '%' },
          { key: 'estimatedMillis', label: '估算自身耗时', render: row => fmt(row.estimatedMillis, 0) + ' ms' },
          { key: 'samples', label: '样本' },
        ]}
        empty="等待持续采样数据"
      />
    </Panel>
  </div>
}
