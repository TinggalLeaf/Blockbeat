# Blockbeat

**Hear the heartbeat of your world.**

Blockbeat is a Minecraft Forge mod that turns your running world into a readable performance
dashboard. It measures server ticks and client frames with precise timers, samples stack traces
in the background to attribute the cost to the mod that caused it, and serves everything through
a local web panel styled after the vanilla Minecraft UI.

Everything stays on your machine: the web server binds to `127.0.0.1` only, and no data is ever
uploaded anywhere.

[English](README.md) · [简体中文](README.zh_cn.md)

---

## Features

| | |
|---|---|
| **Precise tick & frame timing** | Tick and frame durations come from Forge events with real timers, not from wall-clock guesses. |
| **Mod attribution** | A low-overhead stack sampler attributes time to the mod that owns the class, and separates *self* time from *inclusive* time. |
| **Work classification** | Sampled frames are classified into rendering, particles, lighting, chunk generation, entities, redstone, I/O and more. |
| **Stutter forensics** | Slow ticks and frames are captured with the live stack trace that triggered them, so you can read the actual culprit. |
| **JFR deep dive** | Start a Java Flight Recorder session from inside the game and parse GC pauses, allocations, CPU hotspots and file I/O. |
| **Live web panel** | A local dashboard with eight analysis pages, refreshes while the game runs and needs no external tool. |
| **Vanilla look** | The panel follows the Minecraft GUI language: square corners, flat blocks, black outlines, pixel type. |

## Requirements

- Minecraft **1.20.1**
- Minecraft **Forge 47.4.29** or newer (loader version range `47+`)
- Java **17**

## Installation

1. Download the `blockbeat` jar from the releases page.
2. Drop it into the `mods` folder of your Minecraft instance.
3. Start the game.

The panel starts automatically at `http://127.0.0.1:8757` and is announced in chat.

## Quick start

Enter the world you want to profile, then run:

```
/blockbeat
```

The command prints a clickable link to the local panel. From there:

- **Performance Overview** shows live TPS, FPS, heap usage and stutter counters.
- **Mod Attribution** ranks installed mods by sampled time — this is where the answer usually is.
- **Stutter Tracking** lists captured slow ticks and frames with the stack trace that caused them.

## Commands

| Command | Description |
|---|---|
| `/blockbeat` | Print the link to the local panel. |
| `/blockbeat help` | Show the command summary in chat. |
| `/blockbeat monitor on\|off` | Enable or disable metric collection. |
| `/blockbeat web on\|off` | Enable or disable the local web server. |
| `/blockbeat set <key> <value>` | Change any runtime setting (same keys as the config below). |
| `/blockbeat sample <5-600>` | Run a timed deep stack sampling session. |
| `/blockbeat jfr` | Start a JFR recording. |
| `/blockbeat stop` | Stop sampling and JFR recording. |
| `/blockbeat reset` | Clear all history and stutter events. |

## Configuration

Settings live in the Forge common config file, `config/blockbeat-common.toml`. Most of them can
also be changed live from the **Analysis & Settings** page of the panel, and the changes are
written back to the file.

| Key | Default | Range | Meaning |
|---|---|---|---|
| `monitor.enabled` | `true` | – | Collect performance metrics at all. |
| `web.enabled` | `true` | – | Run the local web panel. |
| `web.port` | `8757` | 1024–65535 | Port of the local panel. Loopback only. |
| `web.refreshMillis` | `1000` | 250–10000 | Recommended panel refresh interval. |
| `collector.historySize` | `1200` | 120–12000 | Samples kept per time series. |
| `collector.slowTickMillis` | `50` | 10–1000 | Threshold that marks a tick as slow. |
| `collector.slowFrameMillis` | `50` | 16–2000 | Threshold that marks a frame as stuttering. |
| `collector.incidentLimit` | `100` | 10–500 | Number of retained stutter events. |
| `sampler.autoStart` | `true` | – | Continuously sample client and server threads. |
| `sampler.intervalMillis` | `20` | 10–1000 | Stack sampling interval. |
| `sampler.defaultSeconds` | `30` | 5–600 | Default duration of a manual sampling session. |

> The port and the history capacity are applied when the game starts again; everything else takes
> effect immediately.

## The panel

| Page | What it answers |
|---|---|
| **Performance Overview** | Is the world healthy right now? |
| **Rendering & Effects** | Is the frame budget going into rendering, particles or lighting? |
| **World & Chunks** | Which dimension is slow, and how much chunk churn is happening? |
| **Mod Attribution** | Which mod owns the time? |
| **Memory & JVM** | Is the heap under pressure and is GC thrashing? |
| **Stutter Tracking** | What exactly was on the stack when it hitched? |
| **JFR Analysis** | What did the JVM itself record during the recording? |
| **Analysis & Settings** | Tune thresholds, sampling and the panel itself. |

## How the numbers are produced

Blockbeat deliberately mixes two kinds of measurement and labels them as such in the UI, so you
never mistake an estimate for a fact.

**Precise timing** — server tick durations and client frame intervals are measured directly from
Forge events. These are real elapsed times and are the numbers to trust.

**Sampled attribution** — a background thread periodically captures the stack of the client render
thread and the server thread. Frames are classified by their top business frame and attributed to
the owning mod by class-loader origin. This is a *sampling estimate*: the sampling rate and the
window length change the result, so treat it as a strong hint rather than a precise measurement.

**JFR** — for questions that need the JVM's own accounting (object allocation, GC pauses, lock
waits, file and socket I/O), record a Java Flight Recorder session. It is the ground truth for
those questions and costs nothing while it is not running.

Cross-check the three sources against each other. When the sampled hotspot and the JFR CPU profile
agree, you have your answer.

## Privacy

- The web server binds to `127.0.0.1` and rejects requests whose `Host` header is not a loopback
  address.
- The panel is served with a strict `Content-Security-Policy` and `X-Content-Type-Options: nosniff`.
- All data lives in the game process memory and in local JFR files under the `blockbeat`
  folder next to your game directory.
- Nothing is uploaded. There is no telemetry, no update check and no account.

## Building from source

```bash
git clone https://github.com/TinggalLeaf/Blockbeat.git
cd Blockbeat
./gradlew build
```

The mod jar is written to `build/libs/`. Use `./gradlew runClient` to launch a development
instance, or `./gradlew runServer` for a dedicated server.

## Developing the web panel

The panel lives in `webui/` and is a Vite + React + TypeScript app. The compiled bundle is
committed to `src/main/resources/assets/blockbeat/web/` so that a plain `./gradlew build`
produces a shippable jar without needing Node.js.

```bash
cd webui
npm install
npm run dev        # http://127.0.0.1:5173, served with mock data
npm run typecheck  # strict TypeScript check
npm run build      # writes into src/main/resources/assets/blockbeat/web/
```

`npm run dev` starts a small mock API so the panel can be worked on without launching Minecraft.

Layout of the panel source:

```
webui/src/
├── App.tsx          application shell: sidebar, header, page routing
├── api.ts           typed client for the in-game HTTP API
├── types.ts         snapshot / report payload types
├── components/      shared display components
│   └── mc.tsx       Minecraft-flavoured wrappers around HeroUI
├── config/nav.ts    navigation definition
├── hooks/           snapshot polling and action handling
├── lib/             formatting helpers
└── pages/           one module per analysis page
```

## Project layout

```
src/main/java/com/github/tinggalleaf/blockbeat/
├── analysis/        stutter detection and incident recording
├── attribution/     mod ownership and work classification
├── collector/       tick, frame, world, JVM and activity collectors
├── command/         the /blockbeat command
├── core/            sample storage and statistics
├── jfr/             JFR recording and report parsing
├── sampler/         asynchronous stack sampler
└── web/             loopback HTTP server and JSON writer
```

## Further reading

- [Minecraft Forge 性能分析 Mod 开发可行性深度研究报告](docs/Minecraft%20Forge%E6%80%A7%E8%83%BD%E5%88%86%E6%9E%90Mod%E5%BC%80%E5%8F%91%E5%8F%AF%E8%A1%8C%E6%80%A7%E6%B7%B1%E5%BA%A6%E7%A0%94%E7%A9%B6%E6%8A%A5%E5%91%8A.md)
  — the design study behind the three-layer measurement architecture.

## License

All Rights Reserved. Minecraft is a trademark of Mojang Studios; this project is not affiliated
with or endorsed by Mojang or Microsoft.

## Credits

Built with [Minecraft Forge](https://github.com/MinecraftForge/MinecraftForge),
[HeroUI](https://heroui.com) and [Tailwind CSS](https://tailwindcss.com).

---

**Author:** MapleLeaf
**Repository:** [github.com/TinggalLeaf/Blockbeat](https://github.com/TinggalLeaf/Blockbeat)
