import { McAccordion, McAccordionItem, McButton, McChip } from '../components/mc'
import { Activity, FileClock, Trash2, TriangleAlert } from 'lucide-react'
import { Empty, Metric, Panel, StatusChip } from '../components'
import type { ActionFn } from '../hooks/useSnapshot'
import { fmt, time } from '../lib/format'
import type { Snapshot } from '../types'

export function IncidentsPage({ data, action }: { data: Snapshot; action: ActionFn }) {
  const items = data.incidents.items
  return <div className="page-grid">
    <section className="metrics four">
      <Metric label="累计卡顿" value={data.incidents.total} detail="自上次清空以来" icon={TriangleAlert}/>
      <Metric label="严重事件" value={data.incidents.critical} detail="超过阈值 4 倍" icon={TriangleAlert} tone="red"/>
      <Metric label="留存事件" value={`${data.incidents.retained} / ${data.incidents.limit}`} detail="固定容量，避免内存增长" icon={FileClock}/>
      <Metric label="最近卡顿" value={time(data.incidents.lastIncidentAt)} detail="本地时间" icon={Activity}/>
    </section>
    <Panel
      title="卡顿时间线"
      subtitle="精确 Tick / 帧事件，点击展开现场栈证据"
      className="span-two"
      action={<McButton size="sm" variant="flat" startContent={<Trash2 size={15}/>} onPress={() => action('/api/reset', '历史与卡顿记录已清空')}>清空历史</McButton>}
    >
      <McAccordion variant="splitted" selectionMode="multiple">
        {items.map(item => <McAccordionItem
          key={item.id}
          aria-label={`${item.kind} ${item.durationMs}`}
          className="incident"
          title={<div className="incident-title">
            <StatusChip value={item.severity}>{item.kind === 'frame' ? '帧卡顿' : '慢 Tick'}</StatusChip>
            <b>{fmt(item.durationMs)} ms</b>
            <span>{time(item.time)}</span>
            <McChip size="sm" variant="flat">{item.suspect}</McChip>
          </div>}
        >
          <div className="incident-body">
            <div className="incident-summary">
              <span>阈值 <b>{item.thresholdMs} ms</b></span>
              <span>主要嫌疑 <b>{item.suspect}</b></span>
              <span>严重度 <b>{item.severity}</b></span>
            </div>
            <p>栈顶为采样触发时现场；主要嫌疑按栈内业务 Mod 出现频次选择，仍需结合热点确认。</p>
            <pre>{item.stack.length ? item.stack.slice(0, 60).join('\n') : '未捕获到线程栈（线程可能已退出）'}</pre>
          </div>
        </McAccordionItem>)}
      </McAccordion>
      {!items.length && <Empty text="暂无卡顿事件。当前状态良好，或可在设置中降低阈值。"/>}
    </Panel>
  </div>
}
