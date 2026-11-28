import type { LucideIcon } from 'lucide-react'
import { Boxes, CircleGauge, FileClock, Layers3, MemoryStick, Settings, Sparkles, TriangleAlert } from 'lucide-react'

export type PageId = 'overview' | 'render' | 'world' | 'mods' | 'jvm' | 'incidents' | 'jfr' | 'settings'

export interface PageDef {
  id: PageId
  label: string
  icon: LucideIcon
  /** 该页所属分组标题，出现在分组第一页之前。 */
  section?: string
}

export const PAGES: PageDef[] = [
  { id: 'overview', label: '性能总览', icon: CircleGauge, section: '监控中心' },
  { id: 'render', label: '渲染与特效', icon: Sparkles },
  { id: 'world', label: '世界与区块', icon: Boxes },
  { id: 'mods', label: 'Mod 归因', icon: Layers3 },
  { id: 'jvm', label: '内存与 JVM', icon: MemoryStick, section: '深度分析' },
  { id: 'incidents', label: '卡顿追踪', icon: TriangleAlert },
  { id: 'jfr', label: 'JFR 深度分析', icon: FileClock },
  { id: 'settings', label: '分析与设置', icon: Settings, section: '系统设置' },
]

export const pageTitle = (id: PageId): string => PAGES.find(item => item.id === id)?.label ?? ''
