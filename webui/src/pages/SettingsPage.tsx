import { useEffect, useState } from 'react'
import { McButton, McChip, McSelect, McToggle } from '../components/mc'
import { HelpCircle, Network, Trash2 } from 'lucide-react'
import { settingUrl } from '../api'
import { DataTable, Panel } from '../components'
import type { ActionFn } from '../hooks/useSnapshot'
import type { Snapshot } from '../types'

const REFRESH_OPTIONS = [500, 1000, 2000, 5000]

export function SettingsPage({ data, action, openHelp }: { data: Snapshot; action: ActionFn; openHelp: () => void }) {
  const settings = data.settings
  const toggle = (key: string, value: string | number | boolean) => action(settingUrl(key, value), '设置已保存')
  return <div className="page-grid">
    <Panel title="采集服务" subtitle="更改立即生效，并写入 Forge 配置">
      <div className="setting-list">
        <SettingRow title="性能检测" text="关闭后停止新指标与卡顿事件采集" value={settings.enabled} onChange={value => toggle('enabled', value)}/>
        <SettingRow title="持续栈采样" text="每 20 ms 观察渲染与服务端线程，实现全 Mod 归因" value={settings.autoSample} onChange={value => toggle('autoSample', value)}/>
        <SettingRow title="本地 Web 面板" text="关闭后当前页面将无法继续刷新；可用 /blockbeat web on 恢复" value={settings.webEnabled} onChange={value => toggle('webEnabled', value)}/>
      </div>
    </Panel>
    <Panel title="分析阈值" subtitle="阈值越低，捕获的小波动越多">
      <div className="threshold-settings">
        <label>慢 Tick 阈值 <b>{settings.slowTickMillis} ms</b><input type="range" min="10" max="500" step="5" value={settings.slowTickMillis} onChange={event => toggle('slowTickMillis', event.target.value)}/></label>
        <label>卡顿帧阈值 <b>{settings.slowFrameMillis} ms</b><input type="range" min="16" max="500" step="2" value={settings.slowFrameMillis} onChange={event => toggle('slowFrameMillis', event.target.value)}/></label>
        <label>面板刷新间隔
          <McSelect
            ariaLabel="刷新间隔"
            value={String(settings.refreshMillis)}
            options={REFRESH_OPTIONS.map(value => ({ value: String(value), label: `${value} ms` }))}
            onChange={value => toggle('refreshMillis', value)}
          />
        </label>
      </div>
    </Panel>
    <Panel title="高级采集参数" subtitle="采样间隔与留存容量立即生效；端口和历史容量重启后生效" className="span-two">
      <div className="advanced-settings">
        <NumberSetting label="栈采样间隔" unit="ms" value={settings.sampleIntervalMillis} min={10} max={1000} onSave={value => toggle('sampleIntervalMillis', value)}/>
        <NumberSetting label="默认采样时长" unit="秒" value={settings.defaultSampleSeconds} min={5} max={600} onSave={value => toggle('defaultSampleSeconds', value)}/>
        <NumberSetting label="卡顿事件容量" unit="条" value={settings.incidentLimit} min={10} max={500} onSave={value => toggle('incidentLimit', value)}/>
        <NumberSetting label="时间序列容量" unit="点" value={settings.historySize} min={120} max={12000} onSave={value => toggle('historySize', value)}/>
        <NumberSetting label="本地服务端口" unit="TCP" value={settings.port} min={1024} max={65535} onSave={value => toggle('port', value)}/>
      </div>
    </Panel>
    <Panel title="监控能力" subtitle="精确计时与采样估算分开呈现" className="span-two">
      <DataTable
        rows={data.capabilities}
        rowKey="id"
        columns={[
          { key: 'name', label: '能力', render: row => <b>{row.name}</b> },
          { key: 'supported', label: '状态', render: () => <McChip size="sm" color="success" variant="flat">已支持</McChip> },
          { key: 'source', label: '数据来源 / 边界' },
        ]}
      />
    </Panel>
    <Panel title="数据与帮助" subtitle="所有操作均只影响本机">
      <div className="button-row">
        <McButton variant="flat" startContent={<HelpCircle size={16}/>} onPress={openHelp}>完整使用帮助</McButton>
        <McButton variant="flat" color="danger" startContent={<Trash2 size={16}/>} onPress={() => action('/api/reset', '分析历史已清空')}>清空所有历史</McButton>
      </div>
    </Panel>
    <Panel title="连接信息" subtitle="仅回环地址，不暴露到局域网">
      <div className="connection-info"><Network/><div>
        <b>http://127.0.0.1:{settings.port}</b>
        <span>历史容量 {settings.historySize} · 卡顿容量 {settings.incidentLimit}</span>
      </div></div>
    </Panel>
  </div>
}

function SettingRow({ title, text, value, onChange }: { title: string; text: string; value: boolean; onChange: (value: boolean) => void }) {
  return <div className="setting-row">
    <div><b>{title}</b><p>{text}</p></div>
    <McToggle checked={value} onChange={onChange} label={title}/>
  </div>
}

function NumberSetting({ label, unit, value, min, max, onSave }: {
  label: string
  unit: string
  value: number
  min: number
  max: number
  onSave: (value: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const save = () => {
    const next = Math.max(min, Math.min(max, Number(draft) || value))
    setDraft(String(next))
    if (next !== value) onSave(next)
  }
  return <label className="number-setting">
    <span>{label}</span>
    <div>
      <input type="number" min={min} max={max} value={draft} onChange={event => setDraft(event.target.value)} onBlur={save} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}/>
      <small>{unit}</small>
    </div>
  </label>
}
