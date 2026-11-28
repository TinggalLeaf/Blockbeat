/** 游戏内 /api/snapshot 返回的数据结构，字段与 BlockbeatRuntime.snapshot() 保持一致。 */

export interface TimePoint {
  time: number
  ms: number
  slow: boolean
}

export interface Series {
  averageMs: number
  p50Ms: number
  p95Ms: number
  p99Ms: number
  maxMs: number
  slowCount: number
  rate: number
  points: TimePoint[]
}

export interface JvmPoint {
  time: number
  bytes: number
  slow: boolean
}

export interface JvmMetrics {
  heapUsed: number
  heapCommitted: number
  heapMax: number
  nonHeapUsed: number
  gcCount: number
  gcTimeMs: number
  recentGcCount: number
  recentGcMs: number
  processCpu: number
  threads: number
  peakThreads: number
  loadedClasses: number
  gcPressure: number
  points: JvmPoint[]
}

export interface Hotspot {
  modId: string
  category: string
  threadName: string
  method: string
  hits: number
  percentage: number
  estimatedMillis: number
  selfMillis: number
  selfPercentage: number
}

export interface SamplerMod {
  modId: string
  samples: number
  percentage: number
  estimatedMillis: number
}

export interface SamplerCategory {
  category: string
  label: string
  samples: number
  percentage: number
}

export interface Sampler {
  running: boolean
  continuous: boolean
  samples: number
  startedAt: number
  hotspots: Hotspot[]
  mods: SamplerMod[]
  categories: SamplerCategory[]
  threads: string[]
}

export type IncidentSeverity = 'medium' | 'high' | 'critical'

export interface Incident {
  id: number
  time: number
  kind: 'tick' | 'frame'
  durationMs: number
  thresholdMs: number
  severity: IncidentSeverity
  suspect: string
  stack: string[]
  owners: Record<string, number>
  context: Record<string, unknown>
}

export interface IncidentSummary {
  total: number
  lastIncidentAt: number
  critical: number
  retained: number
  limit: number
  items: Incident[]
  persistent: boolean
  file: string
}

export interface WorldRow {
  dimension: string
  averageMs: number
  p95Ms: number
  maxMs: number
  entities: number
  blockEntities: number
  loadedChunks: number
}

export interface ModEntityRow {
  modId: string
  entities: number
}

export interface ModBlockEntityRow {
  modId: string
  blockEntities: number
}

export interface BlockEntityTypeRow {
  type: string
  count: number
  modId: string
}

export interface Activity {
  chunkLoads: number
  chunkUnloads: number
  entityJoins: number
  entityLeaves: number
  worldLoads: number
  worldUnloads: number
  saveEvents: number
  uptimeSeconds: number
}

export interface Capability {
  id: string
  name: string
  supported: boolean
  source: string
}

export interface Environment {
  state: 'idle' | 'running'
  dedicated: boolean
  levelName?: string
  motd?: string
  tickCount?: number
  maxPlayers?: number
  onlineMode?: boolean
}

export interface ClientEnvironment {
  available: boolean
  renderDistance?: number
  simulationDistance?: number
  graphicsMode?: string
  particles?: string
  frameLimit?: number
  vsync?: boolean
  resourcePacks?: string[]
  level?: string
  gpuHint?: string
}

export interface Settings {
  enabled: boolean
  webEnabled: boolean
  autoSample: boolean
  slowTickMillis: number
  slowFrameMillis: number
  refreshMillis: number
  port: number
  historySize: number
  incidentLimit: number
  sampleIntervalMillis: number
  defaultSampleSeconds: number
}

export interface JfrState {
  recording: boolean
  file: string
}

export interface ModDescriptor {
  modId: string
  displayName: string
  version: string
}

export interface Diagnostic {
  severity: 'good' | 'medium' | 'high'
  title: string
  detail: string
}

export interface Snapshot {
  generatedAt: number
  serverRunning: boolean
  entities: number
  players: number
  loadedChunks: number
  worlds: WorldRow[]
  entitiesByMod: ModEntityRow[]
  blockEntities: number
  blockEntitiesByMod: ModBlockEntityRow[]
  blockEntityTypes: BlockEntityTypeRow[]
  ticks: Series
  frames: Series
  jvm: JvmMetrics
  sampler: Sampler
  incidents: IncidentSummary
  activity: Activity
  capabilities: Capability[]
  environment: Environment
  client: ClientEnvironment
  settings: Settings
  jfr: JfrState
  mods: ModDescriptor[]
  diagnostics: Diagnostic[]
}

export interface Help {
  commands: string[]
  methodology: string[]
  privacy: string
}

export interface JfrTimelinePoint {
  time: number
  cpuSamples: number
  gcMs: number
  allocatedMiB: number
  waitMs: number
  ioMs: number
}

export interface JfrHotspot {
  modId: string
  method: string
  samples: number
}

export interface JfrFileHotspot {
  path: string
  durationMs: number
}

export interface JfrAllocationType {
  type: string
  allocatedBytes: number
}

export interface JfrReport {
  available: boolean
  message?: string
  file?: string
  events?: number
  durationSeconds?: number
  cpuSamples?: number
  gcCount?: number
  gcPauseMs?: number
  maxGcPauseMs?: number
  allocatedMiB?: number
  waitMs?: number
  ioMs?: number
  fileHotspots?: JfrFileHotspot[]
  allocationTypes?: JfrAllocationType[]
  hotspots?: JfrHotspot[]
  timeline?: JfrTimelinePoint[]
}
