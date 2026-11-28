import { McChip } from '../components/mc'
import { Box, ChartNoAxesCombined, Sparkles } from 'lucide-react'
import { Bars, DataTable, LineChart, Metric, ModChip, Panel } from '../components'
import { fmt } from '../lib/format'
import type { Snapshot } from '../types'

const RENDER_CATEGORIES = ['render', 'particles', 'lighting', 'chunk']

export function RenderPage({ data }: { data: Snapshot }) {
  const categories = data.sampler.categories.filter(row => RENDER_CATEGORIES.includes(row.category))
  const hotspots = data.sampler.hotspots.filter(row => ['render', 'particles', 'lighting'].includes(row.category))
  const client = data.client
  return <div className="page-grid">
    <section className="metrics four">
      <Metric label="平均 FPS" value={fmt(data.frames.rate)} detail={`1% 体验参考 P99 ${fmt(data.frames.p99Ms)} ms`} icon={ChartNoAxesCombined}/>
      <Metric label="渲染估算占比" value={fmt(categories.find(row => row.category === 'render')?.percentage) + '%'} detail="来自渲染线程采样" icon={Sparkles}/>
      <Metric label="粒子 / 特效" value={fmt(categories.find(row => row.category === 'particles')?.percentage) + '%'} detail={client.particles || '无客户端'} icon={Sparkles}/>
      <Metric label="渲染距离" value={client.renderDistance ?? '—'} detail={`模拟距离 ${client.simulationDistance ?? '—'} 区块`} icon={Box}/>
    </section>
    <Panel title="帧时间分布" subtitle="排查突然卡顿应同时查看下方的卡顿事件">
      <LineChart points={data.frames.points} threshold={data.settings.slowFrameMillis} color="#55ffff"/>
    </Panel>
    <Panel title="渲染管线 / 特效负载" subtitle="模型、材质、光照与粒子调用栈分类">
      <Bars rows={categories}/>
    </Panel>
    <Panel title="客户端渲染环境" subtitle="对比配置更改前后的数据">
      <div className="kv-grid">{([
        ['图像品质', client.graphicsMode],
        ['帧率上限', client.frameLimit],
        ['垂直同步', client.vsync],
        ['当前维度', client.level],
        ['粒子等级', client.particles],
      ] as [string, unknown][]).map(([label, value]) => <div key={label}><span>{label}</span><b>{String(value ?? '—')}</b></div>)}</div>
      <div className="pack-list">{(client.resourcePacks || []).map(pack => <McChip key={pack} variant="bordered" size="sm">{pack}</McChip>)}</div>
      <p className="method-note">{client.gpuHint}</p>
    </Panel>
    <Panel title="渲染相关热点" subtitle="方法级自身耗时为采样估算">
      <DataTable
        rows={hotspots.slice(0, 20)}
        columns={[
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'category', label: '类别' },
          { key: 'method', label: '方法', render: row => <code>{row.method}</code> },
          { key: 'selfPercentage', label: '自身占比', render: row => fmt(row.selfPercentage) + '%' },
        ]}
        empty="暂无渲染热点，先进入世界并移动视角"
      />
    </Panel>
  </div>
}
