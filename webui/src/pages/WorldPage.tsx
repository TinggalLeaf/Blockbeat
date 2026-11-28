import { Box, Boxes, HardDrive, Layers3 } from 'lucide-react'
import { Bars, DataTable, Metric, ModChip, Panel } from '../components'
import { fmt } from '../lib/format'
import type { Snapshot } from '../types'

const WORLD_CATEGORIES = ['chunk', 'entity', 'redstone', 'lighting', 'io']

export function WorldPage({ data }: { data: Snapshot }) {
  return <div className="page-grid">
    <section className="metrics four">
      <Metric label="实体总数" value={data.entities.toLocaleString()} detail={`${data.players} 名在线玩家`} icon={Boxes}/>
      <Metric label="已加载区块" value={data.loadedChunks.toLocaleString()} detail={`累计加载 ${data.activity.chunkLoads}`} icon={Box}/>
      <Metric label="维度数量" value={data.worlds.length} detail={`世界加载事件 ${data.activity.worldLoads}`} icon={Layers3}/>
      <Metric label="方块实体 Ticker" value={(data.blockEntities || 0).toLocaleString()} detail={`I/O 采样 ${fmt(data.sampler.categories.find(row => row.category === 'io')?.percentage)}%`} icon={HardDrive}/>
    </section>
    <Panel title="维度 Tick 与区块系统" subtitle="精确维度耗时；生成、光照与 I/O 在分类采样中归因" className="span-two">
      <DataTable
        rows={data.worlds}
        rowKey="dimension"
        columns={[
          { key: 'dimension', label: '维度', render: row => <b>{row.dimension}</b> },
          { key: 'averageMs', label: '平均', render: row => fmt(row.averageMs) + ' ms' },
          { key: 'p95Ms', label: 'P95', render: row => fmt(row.p95Ms) + ' ms' },
          { key: 'maxMs', label: '峰值', render: row => fmt(row.maxMs) + ' ms' },
          { key: 'entities', label: '实体' },
          { key: 'blockEntities', label: '方块实体 Ticker' },
          { key: 'loadedChunks', label: '已加载区块' },
        ]}
        empty="进入世界后显示维度指标"
      />
    </Panel>
    <Panel title="世界事件活动" subtitle="用于识别加载地图与区块 churn">
      <div className="activity-grid">{([
        ['区块加载', data.activity.chunkLoads],
        ['区块卸载', data.activity.chunkUnloads],
        ['实体加入', data.activity.entityJoins],
        ['实体离开', data.activity.entityLeaves],
        ['世界加载', data.activity.worldLoads],
        ['世界卸载', data.activity.worldUnloads],
      ] as [string, number][]).map(([label, value]) => <div key={label}><span>{label}</span><b>{Number(value).toLocaleString()}</b></div>)}</div>
    </Panel>
    <Panel title="世界工作负载" subtitle="区块、实体、红石、光照与存档">
      <Bars rows={data.sampler.categories.filter(row => WORLD_CATEGORIES.includes(row.category))}/>
    </Panel>
    <Panel title="实体注册来源" subtitle="数量不是耗时；结合方法热点判断性能影响">
      <DataTable
        rows={data.entitiesByMod}
        columns={[
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'entities', label: '实体数量' },
        ]}
        empty="暂无实体分布"
      />
    </Panel>
    <Panel title="方块实体 Mod 来源" subtitle="只统计正在实际 tick 的 ticker">
      <DataTable
        rows={data.blockEntitiesByMod || []}
        columns={[
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'blockEntities', label: '活动 Ticker' },
        ]}
        empty="暂无方块实体分布"
      />
    </Panel>
    <Panel title="方块实体类型" subtitle="精确类型数量，定位机器、存储与渲染附属对象" className="span-two">
      <DataTable
        rows={(data.blockEntityTypes || []).slice(0, 30)}
        rowKey="type"
        columns={[
          { key: 'type', label: '类型', render: row => <code>{row.type}</code> },
          { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
          { key: 'count', label: '活动 Ticker' },
        ]}
        empty="进入世界后显示真实 ticker 统计"
      />
    </Panel>
  </div>
}
