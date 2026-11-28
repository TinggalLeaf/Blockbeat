import { Cpu, MemoryStick, Network, RefreshCw } from 'lucide-react'
import { LineChart, Metric, Panel } from '../components'
import { bytes, fmt } from '../lib/format'
import type { Snapshot } from '../types'

export function JvmPage({ data }: { data: Snapshot }) {
  const { jvm } = data
  const points = (jvm.points || []).map(point => ({ time: point.time, ms: point.bytes / 1048576, slow: point.slow }))
  return <div className="page-grid">
    <section className="metrics four">
      <Metric label="堆使用" value={bytes(jvm.heapUsed)} detail={`已提交 ${bytes(jvm.heapCommitted)}`} icon={MemoryStick} progress={jvm.heapUsed / jvm.heapMax * 100}/>
      <Metric label="GC 压力" value={fmt(jvm.recentGcMs) + ' ms/s'} detail={`累计 ${jvm.gcCount} 次 / ${fmt(jvm.gcTimeMs, 0)} ms`} icon={RefreshCw} tone={jvm.recentGcMs > 100 ? 'red' : 'green'}/>
      <Metric label="进程 CPU" value={fmt(jvm.processCpu * 100) + '%'} detail="整个 JVM 进程" icon={Cpu}/>
      <Metric label="线程 / 类" value={`${jvm.threads} / ${jvm.loadedClasses}`} detail={`峰值线程 ${jvm.peakThreads}`} icon={Network}/>
    </section>
    <Panel title="堆内存趋势" subtitle="每秒采样 · 用于识别分配增长和 GC 后回落" className="span-two">
      <LineChart points={points} threshold={0} color="#ffaa00" unit="MiB"/>
      <div className="chart-unit">单位：MiB · 每秒 JMX 采样</div>
    </Panel>
    <Panel title="内存细节" subtitle="JMX 实时值">
      <div className="kv-grid">{([
        ['堆上限', bytes(jvm.heapMax)],
        ['堆已提交', bytes(jvm.heapCommitted)],
        ['非堆使用', bytes(jvm.nonHeapUsed)],
        ['已加载类', jvm.loadedClasses],
        ['活动线程', jvm.threads],
        ['最近 GC 次数', jvm.recentGcCount],
      ] as [string, string | number][]).map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
    </Panel>
    <Panel title="JVM 分析建议" subtitle="需要对象分配详情时使用 JFR">
      <div className="explain"><MemoryStick/><p>持续高堆占用不等于泄漏。先观察 GC 后基线是否抬升，再录制 JFR 对比对象分配、GC 暂停和锁等待。</p></div>
    </Panel>
  </div>
}
