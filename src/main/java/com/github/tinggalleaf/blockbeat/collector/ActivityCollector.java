package com.github.tinggalleaf.blockbeat.collector;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public final class ActivityCollector {
    private final ConcurrentHashMap<String, AtomicLong> counters = new ConcurrentHashMap<>();
    private volatile long startedAt = System.currentTimeMillis();

    public void increment(String name) { counters.computeIfAbsent(name, ignored -> new AtomicLong()).incrementAndGet(); }
    public long count(String name) { return counters.getOrDefault(name, new AtomicLong()).get(); }

    public Map<String, Object> snapshot() {
        return Map.of(
                "chunkLoads", count("chunkLoads"), "chunkUnloads", count("chunkUnloads"),
                "entityJoins", count("entityJoins"), "entityLeaves", count("entityLeaves"),
                "worldLoads", count("worldLoads"), "worldUnloads", count("worldUnloads"),
                "saveEvents", count("saveEvents"), "uptimeSeconds", (System.currentTimeMillis() - startedAt) / 1000);
    }

    public List<Map<String, Object>> capabilities() {
        return List.of(
                capability("server", "服务端 Tick / 维度", true, "Forge 事件精确计时"),
                capability("frames", "帧率 / 帧时间", true, "客户端渲染 Tick 间隔"),
                capability("mods", "全 Mod 方法归因", true, "栈采样 + JAR 代码来源"),
                capability("render", "模型 / 粒子 / 光影", true, "调用栈分类估算；不宣称 GPU 精确耗时"),
                capability("chunks", "区块与光照", true, "事件计数 + 调用栈分类"),
                capability("io", "地图 / 存档解析", true, "JFR 文件 I/O 与调用栈分类"),
                capability("jvm", "JVM / GC", true, "JMX 实时指标 + JFR 录制"),
                capability("incidents", "卡顿事件留存", true, "保留触发时栈、趋势和归因"));
    }

    private Map<String, Object> capability(String id, String name, boolean supported, String source) {
        return Map.of("id", id, "name", name, "supported", supported, "source", source);
    }

    public void clear() { counters.clear(); startedAt = System.currentTimeMillis(); }
}
