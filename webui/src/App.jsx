import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Accordion, AccordionItem, Button, Chip, Input, Modal, ModalBody, ModalContent, ModalHeader, Select, SelectItem, Switch, Tooltip } from '@heroui/react'
import { Activity, Box, Boxes, Bug, ChartNoAxesCombined, CircleGauge, Cpu, Download, FileClock, Gamepad2, HardDrive, HelpCircle, Layers3, MemoryStick, Menu, Network, Pause, Play, RefreshCw, Search, Settings, Sparkles, SquareActivity, Trash2, TriangleAlert, X, Zap } from 'lucide-react'
import { Bars, DataTable, Empty, LineChart, Metric, Panel, StatusChip, bytes, fmt, time } from './components'

const pages = [
  { id: 'overview', label: '性能总览', icon: CircleGauge },
  { id: 'render', label: '渲染与特效', icon: Sparkles },
  { id: 'world', label: '世界与区块', icon: Boxes },
  { id: 'mods', label: 'Mod 归因', icon: Layers3 },
  { id: 'jvm', label: '内存与 JVM', icon: MemoryStick },
  { id: 'incidents', label: '卡顿追踪', icon: TriangleAlert },
  { id: 'jfr', label: 'JFR 深度分析', icon: FileClock },
  { id: 'settings', label: '分析与设置', icon: Settings },
]
const api = async (path, options) => {
  const response = await fetch(path, { cache: 'no-store', ...options })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || body.message || `HTTP ${response.status}`)
  return body
}
const modChip = row => <Chip size="sm" variant="flat" className="mod-chip">{row.modId}</Chip>

export default function App() {
  const [page, setPage] = useState('overview')
  const [data, setData] = useState(null)
  const [connected, setConnected] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [help, setHelp] = useState(null)
  const refresh = useCallback(async () => {
    try { const value = await api('/api/snapshot'); setData(value); setConnected(true) }
    catch { setConnected(false) }
  }, [])
  useEffect(() => { refresh(); const timer = setInterval(refresh, data?.settings?.refreshMillis || 1000); return () => clearInterval(timer) }, [refresh, data?.settings?.refreshMillis])
  const action = async (path, message) => {
    if (busy) return
    setBusy(true)
    try { await api(path, { method: 'POST' }); await refresh(); setNotice(message || '操作已完成') }
    catch (error) { setNotice(error.message) } finally { setBusy(false); setTimeout(() => setNotice(''), 3500) }
  }
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = `blockbeat-${Date.now()}.json`; link.click(); URL.revokeObjectURL(url)
  }
  const openHelp = async () => { setHelpOpen(true); try { setHelp(await api('/api/help')) } catch {} }
  if (!data) return <div className="loading-screen"><div className="brand-cube"><SquareActivity /></div><h1>BLOCKBEAT</h1><p>{connected ? '正在整理性能数据…' : '等待游戏内分析服务启动…'}</p><RefreshCw className="spin" /></div>
  const pageTitle = pages.find(item => item.id === page)?.label
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="logo"><div className="brand-cube"><SquareActivity /></div><div><b>BLOCKBEAT</b><span>PERFORMANCE LAB</span></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X/></button></div>
      <div className="world-status"><i className={data.serverRunning ? 'online' : ''}/><div><b>{data.environment?.levelName || '分析器已就绪'}</b><span>{data.serverRunning ? '世界运行中 · 实时采集' : '等待进入世界'}</span></div></div>
      <nav>{pages.map((item, index) => <React.Fragment key={item.id}>{[0, 5, 7].includes(index) && <span className="nav-section">{index === 0 ? '监控中心' : index === 5 ? '深度分析' : '系统设置'}</span>}<button className={page === item.id ? 'active' : ''} onClick={() => { setPage(item.id); setMobileOpen(false) }}><item.icon size={18}/><span>{item.label}</span>{item.id === 'incidents' && data.incidents.retained > 0 && <em>{data.incidents.retained}</em>}</button></React.Fragment>)}</nav>
      <div className="sidebar-bottom"><div className="collector-state"><span>采集状态</span><Chip size="sm" color={data.settings.enabled ? 'success' : 'default'} variant="flat">{data.settings.enabled ? '运行中' : '已暂停'}</Chip></div><small>v2.0 · LOCAL ONLY</small></div>
    </aside>
    {mobileOpen && <div className="backdrop" onClick={() => setMobileOpen(false)}/>}
    <div className="main-shell">
      <header><div className="header-title"><button className="menu-button" onClick={() => setMobileOpen(true)}><Menu/></button><div><span className="breadcrumb">分析中心 / {pageTitle}</span><h1>{pageTitle}</h1></div></div><div className="header-actions"><div className={`live ${connected ? '' : 'offline'}`}><i/>{connected ? 'LIVE' : 'OFFLINE'}</div><Tooltip content="导出当前完整快照"><Button isIconOnly variant="flat" onPress={exportData}><Download size={18}/></Button></Tooltip><Tooltip content="帮助与方法说明"><Button isIconOnly variant="flat" onPress={openHelp}><HelpCircle size={18}/></Button></Tooltip><Button color="success" className="monitor-button" startContent={data.settings.enabled ? <Pause size={16}/> : <Play size={16}/>} onPress={() => action(`/api/settings?key=enabled&value=${!data.settings.enabled}`, data.settings.enabled ? '采集已暂停' : '采集已恢复')}>{data.settings.enabled ? '暂停采集' : '恢复采集'}</Button></div></header>
      <main data-page={page}>
        {notice && <div className="toast"><Activity size={16}/>{notice}</div>}
        {page === 'overview' && <Overview data={data} setPage={setPage}/>}
        {page === 'render' && <Render data={data}/>}
        {page === 'world' && <World data={data}/>}
        {page === 'mods' && <Mods data={data} query={query} setQuery={setQuery}/>} 
        {page === 'jvm' && <Jvm data={data}/>}
        {page === 'incidents' && <Incidents data={data} action={action}/>}
        {page === 'jfr' && <Jfr data={data} action={action}/>}
        {page === 'settings' && <SettingsPage data={data} action={action} openHelp={openHelp}/>}
      </main>
      <footer><span>BLOCKBEAT · 数据只留在本机</span><span>最后更新 {time(data.generatedAt)} · {data.mods.length} 个 Mod</span></footer>
    </div>
    <Modal isOpen={helpOpen} onOpenChange={setHelpOpen} size="2xl" scrollBehavior="inside" className="dark help-modal"><ModalContent><ModalHeader><Gamepad2/>Blockbeat 使用与分析指南</ModalHeader><ModalBody>{help ? <><h3>游戏内命令</h3>{help.commands.map(item => <code key={item}>{item}</code>)}<h3>指标如何解读</h3><ul>{help.methodology.map(item => <li key={item}>{item}</li>)}</ul><p>{help.privacy}</p></> : '正在加载…'}</ModalBody></ModalContent></Modal>
  </div>
}

function Overview({ data, setPage }) {
  const { ticks, frames, jvm, sampler } = data
  return <div className="page-grid overview-grid">
    <section className="metrics four"><Metric label="逻辑 TPS" value={data.serverRunning ? fmt(ticks.rate) : '—'} detail={`MSPT ${fmt(ticks.averageMs)} · P95 ${fmt(ticks.p95Ms)}`} icon={Zap}/><Metric label="渲染 FPS" value={frames.points.length ? fmt(frames.rate) : '—'} detail={`帧 ${fmt(frames.averageMs)} ms · P99 ${fmt(frames.p99Ms)}`} icon={ChartNoAxesCombined}/><Metric label="堆内存" value={bytes(jvm.heapUsed)} detail={`上限 ${bytes(jvm.heapMax)} · GC ${jvm.recentGcMs} ms/s`} icon={MemoryStick} progress={jvm.heapUsed / jvm.heapMax * 100}/><Metric label="卡顿事件" value={data.incidents.retained} detail={`累计 ${data.incidents.total} · 严重 ${data.incidents.critical}`} icon={TriangleAlert} tone={data.incidents.critical ? 'red' : 'amber'}/></section>
    <Panel title="服务端 Tick 脉搏" subtitle="目标 20 TPS / 50 ms · 观察 P95 与突发峰值" action={<Chip size="sm" variant="flat">{ticks.points.length} 样本</Chip>}><LineChart points={ticks.points} threshold={data.settings.slowTickMillis}/></Panel>
    <Panel title="客户端帧循环" subtitle="帧间隔包含渲染、客户端逻辑与等待"><LineChart points={frames.points} threshold={data.settings.slowFrameMillis} color="#65b7ff"/></Panel>
    <Panel title="实时工作负载" subtitle="按当前栈顶业务帧分类，属于采样估算"><Bars rows={sampler.categories}/></Panel>
    <Panel title="智能诊断" subtitle="基于当前阈值与历史窗口"><div className="diagnostics">{data.diagnostics.map((item, i) => <div key={i} className={item.severity}><StatusChip value={item.severity}>{item.severity === 'good' ? '正常' : item.severity === 'high' ? '高' : '注意'}</StatusChip><div><b>{item.title}</b><p>{item.detail}</p></div></div>)}</div><Button size="sm" variant="flat" onPress={() => setPage('incidents')}>查看根因证据 →</Button></Panel>
    <Panel title="最活跃 Mod" subtitle="按栈顶自身样本占比排序" className="span-two"><DataTable rows={sampler.mods.slice(0, 8)} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'percentage', label: '自身占比', render: r => fmt(r.percentage) + '%' }, { key: 'estimatedMillis', label: '估算自身耗时', render: r => fmt(r.estimatedMillis, 0) + ' ms' }, { key: 'samples', label: '样本' }]} empty="等待持续采样数据"/></Panel>
  </div>
}

function Render({ data }) {
  const categories = data.sampler.categories.filter(row => ['render', 'particles', 'lighting', 'chunk'].includes(row.category))
  const hotspots = data.sampler.hotspots.filter(row => ['render', 'particles', 'lighting'].includes(row.category))
  const client = data.client
  return <div className="page-grid"><section className="metrics four"><Metric label="平均 FPS" value={fmt(data.frames.rate)} detail={`1% 体验参考 P99 ${fmt(data.frames.p99Ms)} ms`} icon={ChartNoAxesCombined}/><Metric label="渲染估算占比" value={fmt(categories.find(r => r.category === 'render')?.percentage) + '%'} detail="来自渲染线程采样" icon={Sparkles}/><Metric label="粒子 / 特效" value={fmt(categories.find(r => r.category === 'particles')?.percentage) + '%'} detail={client.particles || '无客户端'} icon={Sparkles}/><Metric label="渲染距离" value={client.renderDistance ?? '—'} detail={`模拟距离 ${client.simulationDistance ?? '—'} 区块`} icon={Box}/></section>
    <Panel title="帧时间分布" subtitle="排查突然卡顿应同时查看下方的卡顿事件"><LineChart points={data.frames.points} threshold={data.settings.slowFrameMillis} color="#65b7ff"/></Panel><Panel title="渲染管线 / 特效负载" subtitle="模型、材质、光照与粒子调用栈分类"><Bars rows={categories}/></Panel>
    <Panel title="客户端渲染环境" subtitle="对比配置更改前后的数据"><div className="kv-grid">{[['图像品质', client.graphicsMode], ['帧率上限', client.frameLimit], ['垂直同步', client.vsync], ['当前维度', client.level], ['粒子等级', client.particles]].map(([k,v]) => <div key={k}><span>{k}</span><b>{String(v ?? '—')}</b></div>)}</div><div className="pack-list">{(client.resourcePacks || []).map(pack => <Chip key={pack} variant="bordered" size="sm">{pack}</Chip>)}</div><p className="method-note">{client.gpuHint}</p></Panel>
    <Panel title="渲染相关热点" subtitle="方法级自身耗时为采样估算"><DataTable rows={hotspots.slice(0, 20)} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'category', label: '类别' }, { key: 'method', label: '方法', render: r => <code>{r.method}</code> }, { key: 'selfPercentage', label: '自身占比', render: r => fmt(r.selfPercentage) + '%' }]} empty="暂无渲染热点，先进入世界并移动视角"/></Panel></div>
}

function World({ data }) {
  return <div className="page-grid"><section className="metrics four"><Metric label="实体总数" value={data.entities.toLocaleString()} detail={`${data.players} 名在线玩家`} icon={Boxes}/><Metric label="已加载区块" value={data.loadedChunks.toLocaleString()} detail={`累计加载 ${data.activity.chunkLoads}`} icon={Box}/><Metric label="维度数量" value={data.worlds.length} detail={`世界加载事件 ${data.activity.worldLoads}`} icon={Layers3}/><Metric label="方块实体 Ticker" value={(data.blockEntities || 0).toLocaleString()} detail={`I/O 采样 ${fmt(data.sampler.categories.find(r => r.category === 'io')?.percentage)}%`} icon={HardDrive}/></section>
    <Panel title="维度 Tick 与区块系统" subtitle="精确维度耗时；生成、光照与 I/O 在分类采样中归因" className="span-two"><DataTable rows={data.worlds} rowKey="dimension" columns={[{ key: 'dimension', label: '维度', render: r => <b>{r.dimension}</b> }, { key: 'averageMs', label: '平均', render: r => fmt(r.averageMs) + ' ms' }, { key: 'p95Ms', label: 'P95', render: r => fmt(r.p95Ms) + ' ms' }, { key: 'maxMs', label: '峰值', render: r => fmt(r.maxMs) + ' ms' }, { key: 'entities', label: '实体' }, { key: 'blockEntities', label: '方块实体 Ticker' }, { key: 'loadedChunks', label: '已加载区块' }]} empty="进入世界后显示维度指标"/></Panel>
    <Panel title="世界事件活动" subtitle="用于识别加载地图与区块 churn"><div className="activity-grid">{[['区块加载', data.activity.chunkLoads], ['区块卸载', data.activity.chunkUnloads], ['实体加入', data.activity.entityJoins], ['实体离开', data.activity.entityLeaves], ['世界加载', data.activity.worldLoads], ['世界卸载', data.activity.worldUnloads]].map(([k,v]) => <div key={k}><span>{k}</span><b>{Number(v).toLocaleString()}</b></div>)}</div></Panel>
    <Panel title="世界工作负载" subtitle="区块、实体、红石、光照与存档"><Bars rows={data.sampler.categories.filter(r => ['chunk','entity','redstone','lighting','io'].includes(r.category))}/></Panel>
    <Panel title="实体注册来源" subtitle="数量不是耗时；结合方法热点判断性能影响"><DataTable rows={data.entitiesByMod} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'entities', label: '实体数量' }]} empty="暂无实体分布"/></Panel><Panel title="方块实体 Mod 来源" subtitle="只统计正在实际 tick 的 ticker"><DataTable rows={data.blockEntitiesByMod || []} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'blockEntities', label: '活动 Ticker' }]} empty="暂无方块实体分布"/></Panel><Panel title="方块实体类型" subtitle="精确类型数量，定位机器、存储与渲染附属对象" className="span-two"><DataTable rows={(data.blockEntityTypes || []).slice(0,30)} rowKey="type" columns={[{ key: 'type', label: '类型', render: r => <code>{r.type}</code> }, { key: 'modId', label: 'MOD', render: modChip }, { key: 'count', label: '活动 Ticker' }]} empty="进入世界后显示真实 ticker 统计"/></Panel></div>
}

function Mods({ data, query, setQuery }) {
  const hotspots = data.sampler.hotspots.filter(row => !query || `${row.modId} ${row.method}`.toLowerCase().includes(query.toLowerCase()))
  const installed = data.mods.filter(mod => !query || `${mod.modId} ${mod.displayName}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="page-grid"><div className="toolbar span-two"><Input aria-label="搜索 Mod 或方法" placeholder="搜索 Mod ID、名称或调用方法…" value={query} onValueChange={setQuery} startContent={<Search size={17}/>} isClearable variant="bordered"/><span>{data.sampler.samples.toLocaleString()} 个栈样本 · {data.sampler.threads.join(' / ') || '等待线程'}</span></div>
    <Panel title="Mod 性能归因" subtitle="覆盖所有已加载 Mod；按类所在 JAR 自动识别来源"><Bars rows={data.sampler.mods} limit={12}/></Panel><Panel title="分析口径" subtitle="避免把相关性误判为精确耗时"><div className="explain"><Bug/><p>“自身”只统计第一个非 JDK 栈帧；“累计”包含其子调用。采样频率与窗口会影响估算，请结合 JFR 与卡顿现场交叉验证。</p></div></Panel>
    <Panel title="全量方法热点" subtitle={`筛选后 ${hotspots.length} 条，显示前 100 条`} className="span-two"><DataTable rows={hotspots.slice(0,100)} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'threadName', label: '线程' }, { key: 'category', label: '类别' }, { key: 'method', label: '方法', render: r => <code>{r.method}</code> }, { key: 'selfMillis', label: '自身估算', render: r => fmt(r.selfMillis, 0) + ' ms' }, { key: 'percentage', label: '累计占比', render: r => fmt(r.percentage) + '%' }]} empty="持续采样正在等待主线程活动"/></Panel>
    <Panel title="已安装 Mod" subtitle={`${installed.length} / ${data.mods.length} 个`} className="span-two"><div className="installed-mods">{installed.map(mod => <div key={mod.modId}><div><b>{mod.displayName}</b><code>{mod.modId}</code></div><Chip size="sm" variant="flat">{mod.version}</Chip></div>)}</div></Panel></div>
}

function Jvm({ data }) {
  const { jvm } = data
  const points = (jvm.points || []).map(p => ({ ...p, ms: p.bytes / 1048576 }))
  return <div className="page-grid"><section className="metrics four"><Metric label="堆使用" value={bytes(jvm.heapUsed)} detail={`已提交 ${bytes(jvm.heapCommitted)}`} icon={MemoryStick} progress={jvm.heapUsed / jvm.heapMax * 100}/><Metric label="GC 压力" value={fmt(jvm.recentGcMs) + ' ms/s'} detail={`累计 ${jvm.gcCount} 次 / ${fmt(jvm.gcTimeMs,0)} ms`} icon={RefreshCw} tone={jvm.recentGcMs > 100 ? 'red' : 'green'}/><Metric label="进程 CPU" value={fmt(jvm.processCpu * 100) + '%'} detail="整个 JVM 进程" icon={Cpu}/><Metric label="线程 / 类" value={`${jvm.threads} / ${jvm.loadedClasses}`} detail={`峰值线程 ${jvm.peakThreads}`} icon={Network}/></section>
    <Panel title="堆内存趋势" subtitle="每秒采样 · 用于识别分配增长和 GC 后回落" className="span-two"><LineChart points={points} threshold={0} color="#bd8cff" unit="MiB"/><div className="chart-unit">单位：MiB · 每秒 JMX 采样</div></Panel>
    <Panel title="内存细节" subtitle="JMX 实时值"><div className="kv-grid">{[['堆上限', bytes(jvm.heapMax)], ['堆已提交', bytes(jvm.heapCommitted)], ['非堆使用', bytes(jvm.nonHeapUsed)], ['已加载类', jvm.loadedClasses], ['活动线程', jvm.threads], ['最近 GC 次数', jvm.recentGcCount]].map(([k,v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div></Panel><Panel title="JVM 分析建议" subtitle="需要对象分配详情时使用 JFR"><div className="explain"><MemoryStick/><p>持续高堆占用不等于泄漏。先观察 GC 后基线是否抬升，再录制 JFR 对比对象分配、GC 暂停和锁等待。</p></div></Panel></div>
}

function Incidents({ data, action }) {
  const items = data.incidents.items
  return <div className="page-grid"><section className="metrics four"><Metric label="累计卡顿" value={data.incidents.total} detail="自上次清空以来" icon={TriangleAlert}/><Metric label="严重事件" value={data.incidents.critical} detail="超过阈值 4 倍" icon={TriangleAlert} tone="red"/><Metric label="留存事件" value={`${data.incidents.retained} / ${data.incidents.limit}`} detail="固定容量，避免内存增长" icon={FileClock}/><Metric label="最近卡顿" value={time(data.incidents.lastIncidentAt)} detail="本地时间" icon={Activity}/></section>
    <Panel title="卡顿时间线" subtitle="精确 Tick / 帧事件，点击展开现场栈证据" className="span-two" action={<Button size="sm" variant="flat" startContent={<Trash2 size={15}/>} onPress={() => action('/api/reset', '历史与卡顿记录已清空')}>清空历史</Button>}><Accordion variant="splitted" selectionMode="multiple">{items.map(item => <AccordionItem key={item.id} aria-label={`${item.kind} ${item.durationMs}`} className="incident" title={<div className="incident-title"><StatusChip value={item.severity}>{item.kind === 'frame' ? '帧卡顿' : '慢 Tick'}</StatusChip><b>{fmt(item.durationMs)} ms</b><span>{time(item.time)}</span><Chip size="sm" variant="flat">{item.suspect}</Chip></div>}><div className="incident-body"><div className="incident-summary"><span>阈值 <b>{item.thresholdMs} ms</b></span><span>主要嫌疑 <b>{item.suspect}</b></span><span>严重度 <b>{item.severity}</b></span></div><p>栈顶为采样触发时现场；主要嫌疑按栈内业务 Mod 出现频次选择，仍需结合热点确认。</p><pre>{item.stack.length ? item.stack.slice(0,60).join('\n') : '未捕获到线程栈（线程可能已退出）'}</pre></div></AccordionItem>)}</Accordion>{!items.length && <Empty text="暂无卡顿事件。当前状态良好，或可在设置中降低阈值。"/>}</Panel></div>
}

function Jfr({ data, action }) {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const load = async () => { setLoading(true); try { setReport(await api('/api/jfr/report')) } catch (error) { setReport({ available: false, message: error.message }) } finally { setLoading(false) } }
  const recording = data.jfr.recording
  return <div className="page-grid"><Panel title="Java Flight Recorder" subtitle="低开销记录 CPU、GC、分配、锁等待与文件 / Socket I/O" className="span-two"><div className="jfr-controls"><div className={`recording-dot ${recording ? 'active' : ''}`}><i/><div><b>{recording ? '正在录制 JVM 事件' : '当前未录制'}</b><span>{data.jfr.file || '录制文件保存在 run/blockbeat 目录'}</span></div></div><Button color={recording ? 'danger' : 'success'} onPress={() => action(recording ? '/api/jfr/stop' : '/api/jfr/start', recording ? 'JFR 已保存' : 'JFR 已启动')}>{recording ? '停止并保存' : '开始 JFR 录制'}</Button><Button variant="flat" isLoading={loading} onPress={load}>解析最近报告</Button></div></Panel>
    {report?.available ? <><section className="metrics four"><Metric label="录制时长" value={fmt(report.durationSeconds) + ' s'} detail={`${report.events.toLocaleString()} 个事件`} icon={FileClock}/><Metric label="GC 总暂停" value={fmt(report.gcPauseMs) + ' ms'} detail={`最大 ${fmt(report.maxGcPauseMs)} ms`} icon={RefreshCw}/><Metric label="对象分配" value={fmt(report.allocatedMiB) + ' MiB'} detail={`CPU 样本 ${report.cpuSamples}`} icon={MemoryStick}/><Metric label="I/O / 等待" value={`${fmt(report.ioMs)} / ${fmt(report.waitMs)}`} detail="毫秒" icon={HardDrive}/></section><Panel title="GC 暂停时间线" subtitle="JFR 事件聚合到秒"><LineChart points={report.timeline.map(p => ({...p,ms:p.gcMs,slow:p.gcMs>50}))} threshold={50} color="#bd8cff"/></Panel><Panel title="CPU 热点" subtitle="JFR 栈顶业务方法"><DataTable rows={report.hotspots} columns={[{ key: 'modId', label: 'MOD', render: modChip }, { key: 'method', label: '方法', render: r => <code>{r.method}</code> }, { key: 'samples', label: 'CPU 样本' }]}/></Panel><Panel title="存档与文件 I/O 热点" subtitle="按文件路径累计 JFR 读写等待"><DataTable rows={report.fileHotspots || []} columns={[{ key: 'path', label: '路径 / 主机', render: r => <code>{r.path}</code> }, { key: 'durationMs', label: '累计耗时', render: r => fmt(r.durationMs) + ' ms' }]} empty="本段录制无文件 I/O 事件"/></Panel><Panel title="对象分配来源" subtitle="用于排查持续分配与 GC 压力"><DataTable rows={report.allocationTypes || []} columns={[{ key: 'type', label: '对象类型', render: r => <code>{r.type}</code> }, { key: 'allocatedBytes', label: '分配量', render: r => bytes(r.allocatedBytes) }]} empty="本段录制未捕获对象分配事件"/></Panel></> : <Panel title="报告与分析步骤" subtitle={report?.message || '停止录制后解析，无需上传任何数据'} className="span-two"><div className="steps">{['进入能稳定复现卡顿的场景', '开始 JFR 并操作游戏 30–120 秒', '停止录制并解析最近报告', '对照卡顿事件、Mod 热点与 I/O / GC 时间线'].map((step,i) => <div key={step}><b>{i+1}</b><span>{step}</span></div>)}</div></Panel>}</div>
}

function SettingsPage({ data, action, openHelp }) {
  const settings = data.settings
  const toggle = (key, value) => action(`/api/settings?key=${key}&value=${value}`, '设置已保存')
  return <div className="page-grid"><Panel title="采集服务" subtitle="更改立即生效，并写入 Forge 配置"><div className="setting-list"><SettingRow title="性能检测" text="关闭后停止新指标与卡顿事件采集" value={settings.enabled} onChange={v => toggle('enabled',v)}/><SettingRow title="持续栈采样" text={`每 20 ms 观察渲染与服务端线程，实现全 Mod 归因`} value={settings.autoSample} onChange={v => toggle('autoSample',v)}/><SettingRow title="本地 Web 面板" text="关闭后当前页面将无法继续刷新；可用 /blockbeat web on 恢复" value={settings.webEnabled} onChange={v => toggle('webEnabled',v)}/></div></Panel>
    <Panel title="分析阈值" subtitle="阈值越低，捕获的小波动越多"><div className="threshold-settings"><label>慢 Tick 阈值 <b>{settings.slowTickMillis} ms</b><input type="range" min="10" max="500" step="5" value={settings.slowTickMillis} onChange={e => toggle('slowTickMillis',e.target.value)}/></label><label>卡顿帧阈值 <b>{settings.slowFrameMillis} ms</b><input type="range" min="16" max="500" step="2" value={settings.slowFrameMillis} onChange={e => toggle('slowFrameMillis',e.target.value)}/></label><label>面板刷新间隔<Select aria-label="刷新间隔" selectedKeys={[String(settings.refreshMillis)]} onSelectionChange={keys => toggle('refreshMillis', [...keys][0])} variant="bordered">{[500,1000,2000,5000].map(v => <SelectItem key={v}>{v} ms</SelectItem>)}</Select></label></div></Panel>
    <Panel title="高级采集参数" subtitle="采样间隔与留存容量立即生效；端口和历史容量重启后生效" className="span-two"><div className="advanced-settings"><NumberSetting label="栈采样间隔" unit="ms" value={settings.sampleIntervalMillis} min={10} max={1000} onSave={v => toggle('sampleIntervalMillis',v)}/><NumberSetting label="默认采样时长" unit="秒" value={settings.defaultSampleSeconds} min={5} max={600} onSave={v => toggle('defaultSampleSeconds',v)}/><NumberSetting label="卡顿事件容量" unit="条" value={settings.incidentLimit} min={10} max={500} onSave={v => toggle('incidentLimit',v)}/><NumberSetting label="时间序列容量" unit="点" value={settings.historySize} min={120} max={12000} onSave={v => toggle('historySize',v)}/><NumberSetting label="本地服务端口" unit="TCP" value={settings.port} min={1024} max={65535} onSave={v => toggle('port',v)}/></div></Panel>
    <Panel title="监控能力" subtitle="精确计时与采样估算分开呈现" className="span-two"><DataTable rows={data.capabilities} rowKey="id" columns={[{ key: 'name', label: '能力', render: r => <b>{r.name}</b> }, { key: 'supported', label: '状态', render: () => <Chip size="sm" color="success" variant="flat">已支持</Chip> }, { key: 'source', label: '数据来源 / 边界' }]}/></Panel>
    <Panel title="数据与帮助" subtitle="所有操作均只影响本机"><div className="button-row"><Button variant="flat" startContent={<HelpCircle size={16}/>} onPress={openHelp}>完整使用帮助</Button><Button variant="flat" color="danger" startContent={<Trash2 size={16}/>} onPress={() => action('/api/reset','分析历史已清空')}>清空所有历史</Button></div></Panel><Panel title="连接信息" subtitle="仅回环地址，不暴露到局域网"><div className="connection-info"><Network/><div><b>http://127.0.0.1:{settings.port}</b><span>历史容量 {settings.historySize} · 卡顿容量 {settings.incidentLimit}</span></div></div></Panel></div>
}

function NumberSetting({ label, unit, value, min, max, onSave }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const save = () => { const next = Math.max(min, Math.min(max, Number(draft) || value)); setDraft(String(next)); if (next !== value) onSave(next) }
  return <label className="number-setting"><span>{label}</span><div><input type="number" min={min} max={max} value={draft} onChange={e => setDraft(e.target.value)} onBlur={save} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/><small>{unit}</small></div></label>
}
function SettingRow({ title, text, value, onChange }) { return <div className="setting-row"><div><b>{title}</b><p>{text}</p></div><Switch isSelected={value} onValueChange={onChange} color="success" aria-label={title}/></div> }
