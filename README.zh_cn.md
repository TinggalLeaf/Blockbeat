# Blockbeat

**听见你的世界的心跳。**

Blockbeat 是一个 Minecraft Forge Mod，把正在运行的世界变成一份可读的性能报告。它用精确计时器
测量服务端 Tick 与客户端帧耗时，在后台采样调用栈并把耗时归因到具体 Mod，再通过一个 Minecraft
原版风格的本地 Web 面板把这一切呈现出来。

所有数据都留在你自己的机器上：Web 服务只绑定 `127.0.0.1`，不会向任何地方上传。

[English](README.md) · [简体中文](README.zh_cn.md)

---

## 功能

| | |
|---|---|
| **精确的 Tick 与帧计时** | Tick 和帧耗时来自 Forge 事件的真实计时器，不是靠墙钟时间估算。 |
| **Mod 归因** | 低开销栈采样把耗时归到拥有该类的 Mod 上，并区分「自身耗时」与「累计耗时」。 |
| **工作负载分类** | 采样帧会被归类为渲染、粒子、光照、区块生成、实体、红石、I/O 等类别。 |
| **卡顿现场取证** | 慢 Tick 与卡顿帧会连同触发时的实时栈一起保留，可以直接读出元凶。 |
| **JFR 深度分析** | 在游戏内启动 Java Flight Recorder，解析 GC 暂停、对象分配、CPU 热点与文件 I/O。 |
| **实时 Web 面板** | 本地面板提供 8 个分析页面，随游戏运行自动刷新，不需要任何外部工具。 |
| **原版视觉** | 面板遵循 Minecraft GUI 语言：直角、纯色块、黑色描边、像素字体。 |

## 运行要求

- Minecraft **1.20.1**
- Minecraft **Forge 47.4.29** 或更高（加载器版本范围 `47+`）
- Java **17**

## 安装

1. 从发布页下载 `blockbeat` 的 jar。
2. 放进 Minecraft 实例的 `mods` 目录。
3. 启动游戏。

面板会自动启动在 `http://127.0.0.1:8757`，并在聊天栏给出提示。

## 快速上手

进入你想分析的世界，然后执行：

```
/blockbeat
```

命令会输出一个可点击的本地面板链接。进入面板后：

- **性能总览** 实时显示 TPS、FPS、堆内存与卡顿计数。
- **Mod 归因** 按采样耗时给已安装的 Mod 排名 —— 答案通常就在这里。
- **卡顿追踪** 列出捕获到的慢 Tick 与卡顿帧，以及触发它们时的调用栈。

## 命令

| 命令 | 说明 |
|---|---|
| `/blockbeat` | 输出本地面板链接。 |
| `/blockbeat help` | 在聊天栏显示命令说明。 |
| `/blockbeat monitor on\|off` | 开关性能指标采集。 |
| `/blockbeat web on\|off` | 开关本地 Web 服务。 |
| `/blockbeat set <配置项> <值>` | 修改任意运行时配置（配置项与下表一致）。 |
| `/blockbeat sample <5-600>` | 执行一次限时深度栈采样。 |
| `/blockbeat jfr` | 开始 JFR 录制。 |
| `/blockbeat stop` | 停止采样与 JFR 录制。 |
| `/blockbeat reset` | 清空全部历史与卡顿事件。 |

## 配置

配置保存在 Forge 通用配置文件 `config/blockbeat-common.toml` 中。多数配置项也可以在面板的
**分析与设置**页面直接修改，改动会写回配置文件。

| 配置项 | 默认值 | 取值范围 | 含义 |
|---|---|---|---|
| `monitor.enabled` | `true` | – | 是否采集性能指标。 |
| `web.enabled` | `true` | – | 是否运行本地 Web 面板。 |
| `web.port` | `8757` | 1024–65535 | 本地面板端口，仅绑定回环地址。 |
| `web.refreshMillis` | `1000` | 250–10000 | 面板推荐刷新间隔。 |
| `collector.historySize` | `1200` | 120–12000 | 每条时间序列保留的样本数。 |
| `collector.slowTickMillis` | `50` | 10–1000 | 判定慢 Tick 的阈值。 |
| `collector.slowFrameMillis` | `50` | 16–2000 | 判定卡顿帧的阈值。 |
| `collector.incidentLimit` | `100` | 10–500 | 保留的卡顿事件数量。 |
| `sampler.autoStart` | `true` | – | 持续采样客户端与服务端线程。 |
| `sampler.intervalMillis` | `20` | 10–1000 | 栈采样间隔。 |
| `sampler.defaultSeconds` | `30` | 5–600 | 手动深度采样的默认时长。 |

> 端口与历史容量会在下次启动游戏时生效，其余配置立即生效。

## 面板页面

| 页面 | 回答什么问题 |
|---|---|
| **性能总览** | 世界现在健康吗？ |
| **渲染与特效** | 帧时间花在渲染、粒子还是光照上了？ |
| **世界与区块** | 哪个维度慢？区块 churn 有多少？ |
| **Mod 归因** | 时间到底属于哪个 Mod？ |
| **内存与 JVM** | 堆吃紧了吗？GC 在抖吗？ |
| **卡顿追踪** | 卡顿那一刻栈上到底是什么？ |
| **JFR 深度分析** | JVM 自己在录制期间记录到了什么？ |
| **分析与设置** | 调整阈值、采样策略与面板本身。 |

## 数据是怎么来的

Blockbeat 刻意混用两种测量方式，并在界面上明确标注，避免把估算当成事实。

**精确计时** —— 服务端 Tick 耗时与客户端帧间隔直接从 Forge 事件测得，是真实耗时，这部分数字可以直接采信。

**采样归因** —— 后台线程定期抓取客户端渲染线程与服务端线程的调用栈，按栈顶业务帧分类，并依据类加载来源
把耗时归给对应 Mod。这是**采样估算**：采样频率与窗口长度都会影响结果，所以它是指向明确方向的强线索，
而不是精确测量值。

**JFR** —— 对于需要 JVM 自己算账的问题（对象分配、GC 暂停、锁等待、文件与 Socket I/O），录制一段
Java Flight Recorder 即可。它是这类问题的事实来源，且不录制时不产生任何开销。

三种数据要交叉验证。当采样热点与 JFR 的 CPU 火焰图指向同一个方法时，答案就确定了。

## 隐私

- Web 服务绑定 `127.0.0.1`，并拒绝 `Host` 头不是回环地址的请求。
- 面板使用严格的 `Content-Security-Policy` 与 `X-Content-Type-Options: nosniff` 提供。
- 所有数据只存在于游戏进程内存，以及游戏目录同级 `blockbeat` 文件夹下的本地 JFR 文件中。
- 不上传任何数据。没有遥测、没有更新检查、没有账号体系。

## 从源码构建

```bash
git clone https://github.com/TinggalLeaf/Blockbeat.git
cd Blockbeat
./gradlew build
```

Mod jar 会输出到 `build/libs/`。用 `./gradlew runClient` 启动开发客户端，或 `./gradlew runServer`
启动专用服务器。

## 开发 Web 面板

面板源码位于 `webui/`，是一个 Vite + React + TypeScript 工程。编译产物会提交到
`src/main/resources/assets/blockbeat/web/`，这样只跑 `./gradlew build` 就能得到可直接使用的 jar，
不需要准备 Node.js 环境。

```bash
cd webui
npm install
npm run dev        # http://127.0.0.1:5173，带 mock 数据
npm run typecheck  # 严格 TypeScript 检查
npm run build      # 输出到 src/main/resources/assets/blockbeat/web/
```

`npm run dev` 会启动一个小型 mock API，不用启动 Minecraft 也能调试面板。

面板源码结构：

```
webui/src/
├── App.tsx          应用外壳：侧边栏、顶栏、页面切换
├── api.ts           游戏内 HTTP API 的类型化客户端
├── types.ts         快照与报告的数据类型
├── components/      通用展示组件
│   └── mc.tsx       HeroUI 的 Minecraft 风格包装
├── config/nav.ts    导航定义
├── hooks/           快照轮询与操作处理
├── lib/             格式化工具
└── pages/           每个分析页一个模块
```

## 项目结构

```
src/main/java/com/github/tinggalleaf/blockbeat/
├── analysis/        卡顿检测与事件记录
├── attribution/     Mod 归属判定与工作负载分类
├── collector/       Tick、帧、世界、JVM 与活动采集器
├── command/         /blockbeat 命令
├── core/            样本存储与统计
├── jfr/             JFR 录制与报告解析
├── sampler/         异步栈采样器
└── web/             回环 HTTP 服务与 JSON 写出
```

## 延伸阅读

- [Minecraft Forge 性能分析 Mod 开发可行性深度研究报告](docs/Minecraft%20Forge%E6%80%A7%E8%83%BD%E5%88%86%E6%9E%90Mod%E5%BC%80%E5%8F%91%E5%8F%AF%E8%A1%8C%E6%80%A7%E6%B7%B1%E5%BA%A6%E7%A0%94%E7%A9%B6%E6%8A%A5%E5%91%8A.md)
  —— 三层测量架构背后的设计调研。

## 许可

保留所有权利。Minecraft 是 Mojang Studios 的商标；本项目与 Mojang、Microsoft 无隶属关系，
也未获得其背书。

## 致谢

使用 [Minecraft Forge](https://github.com/MinecraftForge/MinecraftForge)、
[HeroUI](https://heroui.com) 与 [Tailwind CSS](https://tailwindcss.com) 构建。

---

**作者：** MapleLeaf
**仓库：** [github.com/TinggalLeaf/Blockbeat](https://github.com/TinggalLeaf/Blockbeat)
