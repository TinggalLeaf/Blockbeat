import { Fragment, useState } from 'react'
import { ModalBody, ModalContent, ModalHeader } from '@heroui/react'
import { McButton, McChip, McModal, McTooltip } from './components/mc'
import { Activity, Download, Gamepad2, HelpCircle, Menu, Pause, Play, RefreshCw, SquareActivity, X } from 'lucide-react'
import { api } from './api'
import { PAGES, pageTitle, type PageId } from './config/nav'
import { useSnapshot } from './hooks/useSnapshot'
import { time } from './lib/format'
import { IncidentsPage, JfrPage, JvmPage, ModsPage, OverviewPage, RenderPage, SettingsPage, WorldPage } from './pages'
import type { Help } from './types'

export default function App() {
  const { data, connected, notice, action } = useSnapshot()
  const [page, setPage] = useState<PageId>('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [help, setHelp] = useState<Help | null>(null)

  const openHelp = async () => {
    setHelpOpen(true)
    try {
      setHelp(await api.help())
    } catch {
      setHelp(null)
    }
  }

  if (!data) return <div className="loading-screen"><div className="brand-cube"><SquareActivity /></div><h1>BLOCKBEAT</h1><p>{connected ? '正在整理性能数据…' : '等待游戏内分析服务启动…'}</p><RefreshCw className="spin" /></div>

  const title = pageTitle(page)
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `blockbeat-${Date.now()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }
  const go = (target: PageId) => {
    setPage(target)
    setMobileOpen(false)
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="logo">
        <div className="brand-cube"><SquareActivity /></div>
        <div><b>BLOCKBEAT</b><span>PERFORMANCE LAB</span></div>
        <button className="mobile-close" onClick={() => setMobileOpen(false)}><X/></button>
      </div>
      <div className="world-status">
        <i className={data.serverRunning ? 'online' : ''}/>
        <div>
          <b>{data.environment?.levelName || '分析器已就绪'}</b>
          <span>{data.serverRunning ? '世界运行中 · 实时采集' : '等待进入世界'}</span>
        </div>
      </div>
      <nav>
        {PAGES.map(item => <Fragment key={item.id}>
          {item.section && <span className="nav-section">{item.section}</span>}
          <button className={page === item.id ? 'active' : ''} onClick={() => go(item.id)}>
            <item.icon size={18}/><span>{item.label}</span>
            {item.id === 'incidents' && data.incidents.retained > 0 && <em>{data.incidents.retained}</em>}
          </button>
        </Fragment>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="collector-state">
          <span>采集状态</span>
          <McChip size="sm" color={data.settings.enabled ? 'success' : 'default'} variant="flat">{data.settings.enabled ? '运行中' : '已暂停'}</McChip>
        </div>
        <small>v2.0 · LOCAL ONLY</small>
      </div>
    </aside>
    {mobileOpen && <div className="backdrop" onClick={() => setMobileOpen(false)}/>}
    <div className="main-shell">
      <header>
        <div className="header-title">
          <button className="menu-button" onClick={() => setMobileOpen(true)}><Menu/></button>
          <div><span className="breadcrumb">分析中心 / {title}</span><h1>{title}</h1></div>
        </div>
        <div className="header-actions">
          <div className={`live ${connected ? '' : 'offline'}`}><i/>{connected ? 'LIVE' : 'OFFLINE'}</div>
          <McTooltip content="导出当前完整快照">
            <McButton variant="flat" className="mc-tool" startContent={<Download size={16}/>} onPress={exportData}>导出</McButton>
          </McTooltip>
          <McTooltip content="帮助与方法说明">
            <McButton variant="flat" className="mc-tool" startContent={<HelpCircle size={16}/>} onPress={openHelp}>帮助</McButton>
          </McTooltip>
          <McButton
            className={`mc-tool ${data.settings.enabled ? 'mc-tool-on' : 'mc-tool-off'}`}
            startContent={data.settings.enabled ? <Pause size={16}/> : <Play size={16}/>}
            onPress={() => action(`/api/settings?key=enabled&value=${!data.settings.enabled}`, data.settings.enabled ? '采集已暂停' : '采集已恢复')}
          >
            {data.settings.enabled ? '暂停采集' : '恢复采集'}
          </McButton>
        </div>
      </header>
      <main data-page={page}>
        {notice && <div className="toast"><Activity size={16}/>{notice}</div>}
        {page === 'overview' && <OverviewPage data={data} onNavigate={go}/>}
        {page === 'render' && <RenderPage data={data}/>}
        {page === 'world' && <WorldPage data={data}/>}
        {page === 'mods' && <ModsPage data={data}/>}
        {page === 'jvm' && <JvmPage data={data}/>}
        {page === 'incidents' && <IncidentsPage data={data} action={action}/>}
        {page === 'jfr' && <JfrPage data={data} action={action}/>}
        {page === 'settings' && <SettingsPage data={data} action={action} openHelp={openHelp}/>}
      </main>
      <footer>
        <span>BLOCKBEAT · 数据只留在本机</span>
        <span>最后更新 {time(data.generatedAt)} · {data.mods.length} 个 Mod</span>
      </footer>
    </div>
    <McModal isOpen={helpOpen} onOpenChange={setHelpOpen} size="2xl" scrollBehavior="inside" className="dark help-modal">
      <ModalContent>
        <ModalHeader><Gamepad2/>Blockbeat 使用与分析指南</ModalHeader>
        <ModalBody>
          {help ? <>
            <h3>游戏内命令</h3>
            {help.commands.map(item => <code key={item}>{item}</code>)}
            <h3>指标如何解读</h3>
            <ul>{help.methodology.map(item => <li key={item}>{item}</li>)}</ul>
            <p>{help.privacy}</p>
          </> : '正在加载…'}
        </ModalBody>
      </ModalContent>
    </McModal>
  </div>
}
