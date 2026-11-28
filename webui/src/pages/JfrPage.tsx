import { useState } from 'react'
import { McButton } from '../components/mc'
import { FileClock, HardDrive, MemoryStick, RefreshCw } from 'lucide-react'
import { api } from '../api'
import { DataTable, LineChart, Metric, ModChip, Panel } from '../components'
import type { ActionFn } from '../hooks/useSnapshot'
import { bytes, fmt } from '../lib/format'
import type { JfrReport, Snapshot } from '../types'

const STEPS = [
  '进入能稳定复现卡顿的场景',
  '开始 JFR 并操作游戏 30–120 秒',
  '停止录制并解析最近报告',
  '对照卡顿事件、Mod 热点与 I/O / GC 时间线',
]

export function JfrPage({ data, action }: { data: Snapshot; action: ActionFn }) {
  const [report, setReport] = useState<JfrReport | null>(null)
  const [loading, setLoading] = useState(false)
  const load = async () => {
    setLoading(true)
    try {
      setReport(await api.jfrReport())
    } catch (error) {
      setReport({ available: false, message: error instanceof Error ? error.message : String(error) })
    } finally {
      setLoading(false)
    }
  }
  const recording = data.jfr.recording
  return <div className="page-grid">
    <Panel title="Java Flight Recorder" subtitle="低开销记录 CPU、GC、分配、锁等待与文件 / Socket I/O" className="span-two">
      <div className="jfr-controls">
        <div className={`recording-dot ${recording ? 'active' : ''}`}><i/><div>
          <b>{recording ? '正在录制 JVM 事件' : '当前未录制'}</b>
          <span>{data.jfr.file || '录制文件保存在 run/blockbeat 目录'}</span>
        </div></div>
        <McButton color={recording ? 'danger' : 'success'} onPress={() => action(recording ? '/api/jfr/stop' : '/api/jfr/start', recording ? 'JFR 已保存' : 'JFR 已启动')}>
          {recording ? '停止并保存' : '开始 JFR 录制'}
        </McButton>
        <McButton variant="flat" isLoading={loading} onPress={load}>解析最近报告</McButton>
      </div>
    </Panel>
    {report?.available ? <>
      <section className="metrics four">
        <Metric label="录制时长" value={fmt(report.durationSeconds) + ' s'} detail={`${(report.events || 0).toLocaleString()} 个事件`} icon={FileClock}/>
        <Metric label="GC 总暂停" value={fmt(report.gcPauseMs) + ' ms'} detail={`最大 ${fmt(report.maxGcPauseMs)} ms`} icon={RefreshCw}/>
        <Metric label="对象分配" value={fmt(report.allocatedMiB) + ' MiB'} detail={`CPU 样本 ${report.cpuSamples || 0}`} icon={MemoryStick}/>
        <Metric label="I/O / 等待" value={`${fmt(report.ioMs)} / ${fmt(report.waitMs)}`} detail="毫秒" icon={HardDrive}/>
      </section>
      <Panel title="GC 暂停时间线" subtitle="JFR 事件聚合到秒">
        <LineChart points={(report.timeline || []).map(point => ({ time: point.time, ms: point.gcMs, slow: point.gcMs > 50 }))} threshold={50} color="#ffaa00"/>
      </Panel>
      <Panel title="CPU 热点" subtitle="JFR 栈顶业务方法">
        <DataTable
          rows={report.hotspots || []}
          columns={[
            { key: 'modId', label: 'MOD', render: row => <ModChip modId={row.modId}/> },
            { key: 'method', label: '方法', render: row => <code>{row.method}</code> },
            { key: 'samples', label: 'CPU 样本' },
          ]}
        />
      </Panel>
      <Panel title="存档与文件 I/O 热点" subtitle="按文件路径累计 JFR 读写等待">
        <DataTable
          rows={report.fileHotspots || []}
          columns={[
            { key: 'path', label: '路径 / 主机', render: row => <code>{row.path}</code> },
            { key: 'durationMs', label: '累计耗时', render: row => fmt(row.durationMs) + ' ms' },
          ]}
          empty="本段录制无文件 I/O 事件"
        />
      </Panel>
      <Panel title="对象分配来源" subtitle="用于排查持续分配与 GC 压力">
        <DataTable
          rows={report.allocationTypes || []}
          columns={[
            { key: 'type', label: '对象类型', render: row => <code>{row.type}</code> },
            { key: 'allocatedBytes', label: '分配量', render: row => bytes(row.allocatedBytes) },
          ]}
          empty="本段录制未捕获对象分配事件"
        />
      </Panel>
    </> : <Panel title="报告与分析步骤" subtitle={report?.message || '停止录制后解析，无需上传任何数据'} className="span-two">
      <div className="steps">{STEPS.map((step, index) => <div key={step}><b>{index + 1}</b><span>{step}</span></div>)}</div>
    </Panel>}
  </div>
}
