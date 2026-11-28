package com.github.tinggalleaf.blockbeat;

import com.github.tinggalleaf.blockbeat.analysis.IncidentRecorder;
import com.github.tinggalleaf.blockbeat.attribution.ModAttributor;
import com.github.tinggalleaf.blockbeat.collector.ActivityCollector;
import com.github.tinggalleaf.blockbeat.collector.ClientEnvironmentCollector;
import com.github.tinggalleaf.blockbeat.collector.FrameCollector;
import com.github.tinggalleaf.blockbeat.collector.JvmCollector;
import com.github.tinggalleaf.blockbeat.collector.TickCollector;
import com.github.tinggalleaf.blockbeat.collector.WorldActivityCollector;
import com.github.tinggalleaf.blockbeat.collector.WorldCollector;
import com.github.tinggalleaf.blockbeat.core.SampleHistory;
import com.github.tinggalleaf.blockbeat.core.Statistics;
import com.github.tinggalleaf.blockbeat.core.TimedSample;
import com.github.tinggalleaf.blockbeat.jfr.JfrRecordingService;
import com.github.tinggalleaf.blockbeat.jfr.JfrReportService;
import com.github.tinggalleaf.blockbeat.sampler.StackSampler;
import net.minecraft.server.MinecraftServer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.loading.FMLEnvironment;
import net.minecraftforge.fml.loading.FMLPaths;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class BlockbeatRuntime implements AutoCloseable {
    private final TickCollector ticks;
    private final WorldCollector worlds;
    private final WorldActivityCollector worldActivity;
    private final FrameCollector frames;
    private final JvmCollector jvm;
    private final ActivityCollector activity;
    private final ModAttributor attributor;
    private final StackSampler sampler;
    private final IncidentRecorder incidents;
    private final JfrRecordingService jfr;
    private final JfrReportService jfrReports;
    private final ClientEnvironmentCollector clientEnvironment;
    private volatile MinecraftServer server;
    private int worldCounter;

    public BlockbeatRuntime() {
        activity = new ActivityCollector();
        jvm = new JvmCollector(new SampleHistory(Math.min(3600, Config.historySize())));
        worlds = new WorldCollector();
        attributor = new ModAttributor();
        sampler = new StackSampler(attributor);
        incidents = new IncidentRecorder(sampler, FMLPaths.GAMEDIR.get());
        jfr = new JfrRecordingService(FMLPaths.GAMEDIR.get());
        jfrReports = new JfrReportService(attributor);
        ticks = new TickCollector(new SampleHistory(Config.historySize()), incidents);
        worldActivity = new WorldActivityCollector(activity);
        MinecraftForge.EVENT_BUS.register(ticks);
        MinecraftForge.EVENT_BUS.register(worlds);
        MinecraftForge.EVENT_BUS.register(worldActivity);
        if (FMLEnvironment.dist == Dist.CLIENT) {
            frames = new FrameCollector(new SampleHistory(Config.historySize()), incidents);
            clientEnvironment = new ClientEnvironmentCollector();
            MinecraftForge.EVENT_BUS.register(frames);
        } else {
            frames = null;
            clientEnvironment = null;
        }
    }

    public void onServerTick(MinecraftServer server) {
        this.server = server;
        if (!Config.enabled()) return;
        sampler.observeThread("server", Thread.currentThread());
        if (Config.autoSample() && !sampler.isRunning()) sampler.startContinuous();
        if (!Config.autoSample() && sampler.isRunning()) sampler.stop();
        if (++worldCounter % 20 == 0) worlds.sample(server);
    }

    public void onClientTick() {
        if (FMLEnvironment.dist == Dist.CLIENT && Config.enabled()) {
            sampler.observeThread("render", Thread.currentThread());
            if (Config.autoSample() && !sampler.isRunning()) sampler.startContinuous();
        }
    }

    public void clearServer() { server = null; worlds.clear(); }

    public Map<String, Object> snapshot() {
        List<TimedSample> tickSamples = ticks.samples();
        List<TimedSample> frameSamples = frames == null ? List.of() : frames.samples();
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("generatedAt", System.currentTimeMillis());
        root.put("serverRunning", server != null);
        root.put("entities", worlds.entities());
        root.put("players", worlds.players());
        root.put("loadedChunks", worlds.loadedChunks());
        root.put("worlds", worlds.worlds());
        root.put("entitiesByMod", worlds.entitiesByMod());
        root.put("blockEntities", worlds.blockEntities());
        root.put("blockEntitiesByMod", worlds.blockEntitiesByMod());
        root.put("blockEntityTypes", worlds.blockEntityTypes());
        root.put("ticks", series(tickSamples, true));
        root.put("frames", series(frameSamples, false));
        root.put("jvm", jvm.snapshot());
        root.put("sampler", sampler.snapshot());
        root.put("incidents", incidents.snapshot());
        root.put("activity", activity.snapshot());
        root.put("capabilities", activity.capabilities());
        root.put("environment", environment());
        root.put("client", clientEnvironment == null ? Map.of("available", false) : clientEnvironment.snapshot());
        root.put("settings", settings());
        root.put("jfr", Map.of("recording", jfr.isRecording(), "file", jfr.currentFile() == null ? "" : jfr.currentFile().toString()));
        root.put("mods", attributor.installedMods());
        root.put("diagnostics", diagnostics(tickSamples, frameSamples));
        return root;
    }

    private Map<String, Object> environment() {
        if (server == null) return Map.of("state", "idle", "dedicated", FMLEnvironment.dist == Dist.DEDICATED_SERVER);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("state", "running");
        result.put("dedicated", server.isDedicatedServer());
        result.put("levelName", server.getWorldData().getLevelName());
        result.put("motd", server.getMotd());
        result.put("tickCount", server.getTickCount());
        result.put("maxPlayers", server.getMaxPlayers());
        result.put("onlineMode", server.usesAuthentication());
        return result;
    }

    private List<Map<String, Object>> diagnostics(List<TimedSample> ticks, List<TimedSample> frames) {
        List<Map<String, Object>> result = new ArrayList<>();
        double mspt = Statistics.averageNanos(ticks) / 1_000_000.0;
        double frame = Statistics.averageNanos(frames) / 1_000_000.0;
        if (mspt > Config.slowTickMillis()) result.add(diagnostic("high", "服务端逻辑持续超时", "平均 MSPT " + String.format("%.1f", mspt) + " ms；查看 Mod 热点与维度 Tick。"));
        if (frame > Config.slowFrameMillis()) result.add(diagnostic("high", "客户端帧循环过慢", "平均帧耗时 " + String.format("%.1f", frame) + " ms；对比渲染、粒子与资源包配置。"));
        Map<String, Object> memory = jvm.snapshot();
        long used = ((Number) memory.getOrDefault("heapUsed", 0)).longValue();
        long max = ((Number) memory.getOrDefault("heapMax", 1)).longValue();
        if (max > 0 && used * 100 / max > 85) result.add(diagnostic("medium", "堆内存压力较高", "当前堆使用超过 85%，结合 GC 压力检查内存分配热点。"));
        if (incidents.snapshot().get("lastIncidentAt").equals(0L)) result.add(diagnostic("good", "暂未捕获卡顿", "当前阈值内没有留存事件，可降低阈值进行精细分析。"));
        if (result.isEmpty()) result.add(diagnostic("good", "运行状态良好", "继续观察 P95 与峰值，而不只是平均值。"));
        return result;
    }

    private Map<String, Object> diagnostic(String severity, String title, String detail) {
        return Map.of("severity", severity, "title", title, "detail", detail);
    }

    private Map<String, Object> series(List<TimedSample> samples, boolean ticks) {
        double average = Statistics.averageNanos(samples) / 1_000_000.0;
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("averageMs", average);
        result.put("p50Ms", Statistics.percentileNanos(samples, 0.50) / 1_000_000.0);
        result.put("p95Ms", Statistics.percentileNanos(samples, 0.95) / 1_000_000.0);
        result.put("p99Ms", Statistics.percentileNanos(samples, 0.99) / 1_000_000.0);
        result.put("maxMs", Statistics.maxNanos(samples) / 1_000_000.0);
        result.put("slowCount", Statistics.slowCount(samples));
        result.put("rate", average <= 0 ? 0 : ticks ? Math.min(20, 1000 / average) : 1000 / average);
        result.put("points", samples.stream().map(sample -> Map.of("time", sample.timestamp(), "ms", sample.durationMillis(), "slow", sample.slow())).toList());
        return result;
    }

    public Map<String, Object> settings() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("enabled", Config.enabled());
        result.put("webEnabled", Config.webEnabled());
        result.put("autoSample", Config.autoSample());
        result.put("slowTickMillis", Config.slowTickMillis());
        result.put("slowFrameMillis", Config.slowFrameMillis());
        result.put("refreshMillis", Config.refreshMillis());
        result.put("port", Config.port());
        result.put("historySize", Config.historySize());
        result.put("incidentLimit", Config.incidentLimit());
        result.put("sampleIntervalMillis", Config.sampleIntervalMillis());
        result.put("defaultSampleSeconds", Config.defaultSampleSeconds());
        return result;
    }

    public synchronized Map<String, Object> updateSetting(String key, boolean value) {
        Config.set(key, value);
        if (key.equals("autoSample") && !value) sampler.stop();
        return settings();
    }

    public synchronized Map<String, Object> updateSetting(String key, int value) {
        Config.set(key, value);
        if (key.equals("sampleIntervalMillis") && sampler.isRunning()) {
            sampler.stop();
            sampler.startContinuous();
        }
        return settings();
    }
    public StackSampler sampler() { return sampler; }
    public JfrRecordingService jfr() { return jfr; }
    public Map<String, Object> jfrReport() throws IOException { return jfrReports.parse(jfr.currentFile()); }
    public void reset() { ticks.clear(); worlds.clear(); jvm.clear(); activity.clear(); incidents.clear(); if (frames != null) frames.clear(); sampler.clear(); }

    @Override public void close() {
        MinecraftForge.EVENT_BUS.unregister(ticks);
        MinecraftForge.EVENT_BUS.unregister(worlds);
        MinecraftForge.EVENT_BUS.unregister(worldActivity);
        if (frames != null) MinecraftForge.EVENT_BUS.unregister(frames);
        sampler.close();
        incidents.close();
        jvm.close();
        jfr.close();
    }
}
