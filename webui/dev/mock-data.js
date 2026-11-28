// 开发期使用的假快照，字段与游戏内 /api/snapshot 保持一致，用于脱离 Minecraft 调试界面。

const now = Date.now()
const random = (min, max) => min + Math.random() * (max - min)

const series = (count, base, spread, slowRate, slowValue) => {
  const points = []
  for (let index = 0; index < count; index += 1) {
    const ms = random(base - spread, base + spread)
    const slow = Math.random() < slowRate
    points.push({ time: now - (count - index) * 1000, ms: slow ? slowValue : ms, slow })
  }
  const values = points.map(point => point.ms)
  const sorted = [...values].sort((a, b) => a - b)
  const percentile = ratio => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))]
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  return {
    averageMs: average,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    maxMs: Math.max(...values),
    slowCount: points.filter(point => point.slow).length,
    rate: average <= 0 ? 0 : 1000 / average,
    points,
  }
}

const modRows = [
  ['create', 'Create', '0.5.1.j'],
  ['mekanism', 'Mekanism', '10.4.4.81'],
  ['thermal_expansion', 'Thermal Expansion', '10.5.0.51'],
  ['minecraft', 'Minecraft', '1.20.1'],
  ['fabric', 'Fabric API', '0.92.2+1.20.1'],
  ['sodium', 'Sodium', '0.5.8'],
  ['entityculling', 'EntityCulling', '1.3.2'],
  ['immediatelyfast', 'ImmediatelyFast', '1.2.3'],
  ['chunks', 'Chunks', '2.0.0'],
  ['litematica', 'Litematica', '0.12.2'],
  ['journeymap', 'JourneyMap', '5.9.0'],
  ['flywheel', 'Flywheel', '0.6.9'],
]

const modIds = modRows.map(row => row[0])

const mods = modRows.map(([modId, displayName, version]) => ({ modId, displayName, version }))

const samplerMods = modIds.slice(0, 8).map((modId, index) => {
  const samples = Math.round(random(900, 4200) / (index + 1))
  return { modId, samples, percentage: samples / 60, estimatedMillis: samples * 20 }
})

const categories = [
  ['render', '渲染管线'],
  ['entity', '实体与方块实体'],
  ['chunk', '区块生成与网格'],
  ['particles', '粒子与特效'],
  ['io', '存档与 I/O'],
  ['lighting', '光照更新'],
  ['redstone', '红石逻辑'],
  ['gc', 'JVM / GC'],
  ['network', '网络'],
  ['other', '其他逻辑'],
].map(([category, label]) => {
  const samples = Math.round(random(120, 900))
  return { category, label, samples, percentage: samples / 22 }
})

const hotspots = modIds.flatMap(modId =>
  ['tick', 'render', 'update', 'step', 'load', 'sync'].map(method => ({
    modId,
    category: categories[Math.floor(Math.random() * categories.length)].category,
    threadName: Math.random() > 0.5 ? 'server' : 'render',
    method: `net.minecraft.${modId}.block.${method}Entity`,
    hits: Math.round(random(40, 900)),
    percentage: random(1, 14),
    estimatedMillis: random(40, 900),
    selfMillis: random(10, 400),
    selfPercentage: random(0.4, 9),
  })),
)

const incidents = Array.from({ length: 7 }, (_, index) => ({
  id: index + 1,
  time: now - index * 42000,
  kind: index % 3 === 0 ? 'frame' : 'tick',
  durationMs: random(58, 420),
  thresholdMs: 50,
  severity: index % 3 === 0 ? 'critical' : index % 3 === 1 ? 'high' : 'medium',
  suspect: modIds[index % modIds.length],
  stack: [
    `java.base/java.lang.Thread.sleep(Native Method)`,
    `net.minecraft.server.level.ServerLevel.tick(ServerLevel.java:${400 + index})`,
    `net.minecraft.world.level.block.entity.HopperBlockEntity.pushItems(HopperBlockEntity.java:${180 + index})`,
    `net.minecraft.world.level.block.state.BlockBehaviour$BlockStateBase.getSignal(BlockBehaviour.java:${240 + index})`,
  ],
  owners: {},
  context: {},
}))

const worlds = [
  { dimension: 'minecraft:overworld', entities: 1243, blockEntities: 842, loadedChunks: 2311 },
  { dimension: 'minecraft:the_nether', entities: 214, blockEntities: 96, loadedChunks: 604 },
  { dimension: 'minecraft:the_end', entities: 37, blockEntities: 12, loadedChunks: 188 },
].map(world => ({
  ...world,
  averageMs: random(3, 26),
  p95Ms: random(12, 62),
  maxMs: random(30, 140),
}))

export const mockSnapshot = () => ({
  generatedAt: Date.now(),
  serverRunning: true,
  entities: 1494,
  players: 2,
  loadedChunks: 3103,
  worlds,
  entitiesByMod: modIds.slice(0, 6).map((modId, index) => ({ modId, entities: Math.round(random(40, 600) / (index + 1)) })),
  blockEntities: 950,
  blockEntitiesByMod: modIds.slice(0, 5).map((modId, index) => ({ modId, blockEntities: Math.round(random(30, 320) / (index + 1)) })),
  blockEntityTypes: [
    { type: 'create:kinetic_belt', count: 312, modId: 'create' },
    { type: 'mekanism:chemical_tank', count: 96, modId: 'mekanism' },
    { type: 'minecraft:hopper', count: 84, modId: 'minecraft' },
    { type: 'thermal_expansion:machine', count: 51, modId: 'thermal_expansion' },
    { type: 'create:mechanical_crafter', count: 33, modId: 'create' },
  ],
  ticks: { ...series(120, 26, 14, 0.08, 78), rate: Math.min(20, 1000 / 30) },
  frames: series(120, 13.5, 5, 0.05, 42),
  jvm: {
    heapUsed: 2147483648,
    heapCommitted: 3221225472,
    heapMax: 4294967296,
    nonHeapUsed: 268435456,
    gcCount: 1842,
    gcTimeMs: 92140,
    recentGcCount: 3,
    recentGcMs: 128,
    processCpu: 0.42,
    threads: 148,
    peakThreads: 171,
    loadedClasses: 18422,
    gcPressure: 12.8,
    points: Array.from({ length: 120 }, (_, index) => ({
      time: now - (120 - index) * 1000,
      bytes: 1800000000 + Math.random() * 500000000,
      slow: false,
    })),
  },
  sampler: {
    running: true,
    continuous: true,
    samples: 14280,
    startedAt: now - 900000,
    hotspots,
    mods: samplerMods,
    categories,
    threads: ['render', 'server'],
  },
  incidents: {
    total: 34,
    lastIncidentAt: now - 42000,
    critical: 3,
    retained: incidents.length,
    limit: 50,
    items: incidents,
    persistent: true,
    file: 'run/blockbeat/incidents.log',
  },
  activity: {
    chunkLoads: 18422,
    chunkUnloads: 15118,
    entityJoins: 6214,
    entityLeaves: 5903,
    worldLoads: 3,
    worldUnloads: 1,
    saveEvents: 128,
    uptimeSeconds: 1840,
  },
  capabilities: [
    { id: 'server', name: '服务端 Tick / 维度', supported: true, source: 'Forge 事件精确计时' },
    { id: 'frames', name: '帧率 / 帧时间', supported: true, source: '客户端渲染 Tick 间隔' },
    { id: 'mods', name: '全 Mod 方法归因', supported: true, source: '栈采样 + JAR 代码来源' },
    { id: 'render', name: '模型 / 粒子 / 光影', supported: true, source: '调用栈分类估算；不宣称 GPU 精确耗时' },
    { id: 'chunks', name: '区块与光照', supported: true, source: '事件计数 + 调用栈分类' },
    { id: 'io', name: '地图 / 存档解析', supported: true, source: 'JFR 文件 I/O 与调用栈分类' },
    { id: 'jvm', name: 'JVM / GC', supported: true, source: 'JMX 实时指标 + JFR 录制' },
    { id: 'incidents', name: '卡顿事件留存', supported: true, source: '保留触发时栈、趋势和归因' },
  ],
  environment: {
    state: 'running',
    dedicated: false,
    levelName: 'Blockbeat 测试世界',
    motd: 'Blockbeat',
    tickCount: 184230,
    maxPlayers: 20,
    onlineMode: false,
  },
  client: {
    available: true,
    renderDistance: 12,
    simulationDistance: 10,
    graphicsMode: 'fancy',
    particles: 'all',
    frameLimit: 240,
    vsync: false,
    resourcePacks: ['minecraft:vanilla', 'create:create_zenith'],
    level: 'minecraft:overworld',
    gpuHint: '光影与 LOD Mod 通过栈热点归因；具体 GPU Pass 需对应 Mod 的 profiler 支持',
  },
  settings: {
    enabled: true,
    webEnabled: true,
    autoSample: true,
    slowTickMillis: 50,
    slowFrameMillis: 33,
    refreshMillis: 1000,
    port: 8757,
    historySize: 3600,
    incidentLimit: 50,
    sampleIntervalMillis: 20,
    defaultSampleSeconds: 60,
  },
  jfr: { recording: false, file: '' },
  mods,
  diagnostics: [
    { severity: 'high', title: '服务端逻辑持续超时', detail: '平均 MSPT 34.2 ms；查看 Mod 热点与维度 Tick。' },
    { severity: 'medium', title: '堆内存压力较高', detail: '当前堆使用超过 85%，结合 GC 压力检查内存分配热点。' },
    { severity: 'good', title: '暂未捕获卡顿', detail: '当前阈值内没有留存事件，可降低阈值进行精细分析。' },
  ],
})

export const mockHelp = () => ({
  commands: [
    '/blockbeat 打开面板',
    '/blockbeat help 查看帮助',
    '/blockbeat monitor on|off 开关采集',
    '/blockbeat web on|off 开关面板',
    '/blockbeat set <配置项> <值> 修改所有运行参数',
    '/blockbeat sample <秒> 限时采样',
    '/blockbeat jfr 开始 JFR',
    '/blockbeat stop 停止采样/JFR',
    '/blockbeat reset 清空历史',
  ],
  methodology: [
    'Tick 与帧间隔来自 Forge 事件精确计时',
    'Mod 与工作分类来自异步栈采样估算，不等于精确 CPU 时间',
    '卡顿事件保留触发时线程栈，适合定位瞬时根因',
    'JFR 用于 GC、分配、锁、文件与 Socket I/O 深度分析',
    '模型、粒子、光影、区块和光照按调用栈特征分类',
  ],
  privacy: '仅绑定 127.0.0.1；数据保留在游戏进程内存和本地 JFR 文件，不上传。',
})

export const mockJfrReport = () => ({
  available: true,
  file: 'run/blockbeat/blockbeat-2026-11-28.jfr',
  events: 48213,
  durationSeconds: 92.4,
  cpuSamples: 18422,
  gcCount: 14,
  gcPauseMs: 1840.5,
  maxGcPauseMs: 128.4,
  allocatedMiB: 4218.6,
  waitMs: 912.3,
  ioMs: 486.2,
  ioBreakdown: [{ operation: 'read', durationMs: 312.4 }],
  fileHotspots: [
    { path: 'world/region/r.0.0.mca', durationMs: 312.4 },
    { path: 'world/playerdata/0001.dat', durationMs: 84.2 },
  ],
  allocationTypes: [
    { type: 'net.minecraft.world.level.chunk.LevelChunk', allocatedBytes: 812451328 },
    { type: 'net.minecraft.network.protocol.game.ClientboundLevelChunkWithLightPacket', allocatedBytes: 421884928 },
  ],
  hotspots: modIds.slice(0, 6).map(modId => ({ modId, method: `net.${modId}.World.tick`, samples: Math.round(random(120, 2400)) })),
  timeline: Array.from({ length: 60 }, (_, index) => ({
    time: now - (60 - index) * 1000,
    cpuSamples: Math.round(random(100, 400)),
    gcMs: random(0, 90),
    allocatedMiB: random(10, 90),
    waitMs: random(0, 40),
    ioMs: random(0, 30),
  })),
})
