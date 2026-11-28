package com.github.tinggalleaf.blockbeat.jfr;

import com.github.tinggalleaf.blockbeat.attribution.ModAttributor;
import jdk.jfr.consumer.RecordedEvent;
import jdk.jfr.consumer.RecordedFrame;
import jdk.jfr.consumer.RecordedMethod;
import jdk.jfr.consumer.RecordedStackTrace;
import jdk.jfr.consumer.RecordingFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 将 JFR 二进制文件转换为网页可直接展示的 CPU、GC、分配、等待与 I/O 报告。
 */
public final class JfrReportService {
    private final ModAttributor attributor;

    /**
     * 创建 JFR 报告解析器。
     *
     * @param attributor 栈帧到 Mod 的归属服务
     */
    public JfrReportService(ModAttributor attributor) {
        this.attributor = attributor;
    }

    /**
     * 解析指定录制文件并聚合常用性能事件。
     *
     * @param file 已关闭的 JFR 文件
     * @return Web 报告 Map，文件不存在时返回说明
     * @throws IOException 文件损坏或不可读取时抛出
     */
    public Map<String, Object> parse(Path file) throws IOException {
        if (file == null || !Files.isRegularFile(file)) {
            return Map.of("available", false, "message", "尚未生成 JFR 文件");
        }
        Map<String, MethodAccumulator> methods = new HashMap<>();
        Map<Long, TimelineBucket> timeline = new HashMap<>();
        EventTotals totals = new EventTotals();
        try (RecordingFile recording = new RecordingFile(file)) {
            while (recording.hasMoreEvents()) {
                RecordedEvent event = recording.readEvent();
                processEvent(event, methods, timeline, totals);
            }
        }
        List<Map<String, Object>> hotspots = methods.values().stream()
                .sorted(Comparator.comparingLong((MethodAccumulator method) -> method.samples).reversed())
                .limit(50).map(MethodAccumulator::snapshot).toList();
        List<Map<String, Object>> points = timeline.entrySet().stream().sorted(Map.Entry.comparingByKey())
                .map(entry -> entry.getValue().snapshot(entry.getKey())).toList();
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("available", true);
        report.put("file", file.toString());
        report.put("events", totals.events);
        report.put("durationSeconds", totals.durationSeconds());
        report.put("cpuSamples", totals.cpuSamples);
        report.put("gcCount", totals.gcCount);
        report.put("gcPauseMs", totals.gcPauseNanos / 1_000_000.0);
        report.put("maxGcPauseMs", totals.maxGcPauseNanos / 1_000_000.0);
        report.put("allocatedMiB", totals.allocatedBytes / 1048576.0);
        report.put("waitMs", totals.waitNanos / 1_000_000.0);
        report.put("ioMs", totals.ioNanos / 1_000_000.0);
        report.put("ioBreakdown", totals.io.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(entry -> Map.<String, Object>of("operation", entry.getKey(), "durationMs", entry.getValue() / 1_000_000.0)).toList());
        report.put("fileHotspots", totals.files.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed()).limit(30)
                .map(entry -> Map.<String, Object>of("path", entry.getKey(), "durationMs", entry.getValue() / 1_000_000.0)).toList());
        report.put("allocationTypes", totals.allocations.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed()).limit(30)
                .map(entry -> Map.<String, Object>of("type", entry.getKey(), "allocatedBytes", entry.getValue())).toList());
        report.put("hotspots", hotspots);
        report.put("timeline", points);
        return report;
    }

    /**
     * 按 JFR 事件类型分发聚合，忽略与本报告无关的普通事件。
     *
     * @param event 单个录制事件
     * @param methods CPU 方法聚合表
     * @param timeline 秒级时间线
     * @param totals 全局概览计数
     */
    private void processEvent(RecordedEvent event, Map<String, MethodAccumulator> methods,
                              Map<Long, TimelineBucket> timeline, EventTotals totals) {
        totals.events++;
        totals.observeTime(event.getStartTime());
        String type = event.getEventType().getName();
        TimelineBucket bucket = timeline.computeIfAbsent(event.getStartTime().getEpochSecond(), ignored -> new TimelineBucket());
        switch (type) {
            case "jdk.ExecutionSample" -> {
                totals.cpuSamples++;
                bucket.cpuSamples++;
                accumulateMethod(event.getStackTrace(), methods);
            }
            case "jdk.GarbageCollection" -> {
                long duration = event.getDuration().toNanos();
                totals.gcCount++;
                totals.gcPauseNanos += duration;
                totals.maxGcPauseNanos = Math.max(totals.maxGcPauseNanos, duration);
                bucket.gcPauseNanos += duration;
            }
            case "jdk.ObjectAllocationInNewTLAB", "jdk.ObjectAllocationOutsideTLAB" -> {
                long bytes = event.hasField("allocationSize") ? event.getLong("allocationSize") : 0;
                totals.allocatedBytes += bytes;
                bucket.allocatedBytes += bytes;
                if (event.hasField("objectClass") && event.getValue("objectClass") != null) {
                    totals.allocations.merge(String.valueOf(event.getValue("objectClass")), bytes, Long::sum);
                }
            }
            case "jdk.JavaMonitorWait", "jdk.ThreadPark", "jdk.ThreadSleep" -> {
                long duration = event.getDuration().toNanos();
                totals.waitNanos += duration;
                bucket.waitNanos += duration;
            }
            case "jdk.FileRead", "jdk.FileWrite", "jdk.SocketRead", "jdk.SocketWrite" -> {
                long duration = event.getDuration().toNanos();
                totals.ioNanos += duration;
                totals.io.merge(type, duration, Long::sum);
                String path = event.hasField("path") ? event.getString("path") : event.hasField("host") ? event.getString("host") : "unknown";
                totals.files.merge(path == null ? "unknown" : path, duration, Long::sum);
                bucket.ioNanos += duration;
            }
            default -> {
                // 其余事件仍计入总数，但不进入概览图表。
            }
        }
    }

    /**
     * 将执行样本的栈顶业务方法聚合为 JFR CPU 热点。
     *
     * @param stack JFR 执行栈
     * @param methods 方法聚合表
     */
    private void accumulateMethod(RecordedStackTrace stack, Map<String, MethodAccumulator> methods) {
        if (stack == null) {
            return;
        }
        for (RecordedFrame frame : stack.getFrames()) {
            RecordedMethod method = frame.getMethod();
            if (method == null || method.getType() == null) {
                continue;
            }
            String className = method.getType().getName();
            String owner = attributor.identify(className);
            if (owner.equals("jdk") || owner.equals("unknown")) {
                continue;
            }
            String name = className + "." + method.getName();
            methods.computeIfAbsent(owner + "|" + name, ignored -> new MethodAccumulator(owner, name)).samples++;
            return;
        }
    }

    /**
     * CPU 热点的可变计数器。
     */
    private static final class MethodAccumulator {
        private final String modId;
        private final String method;
        private long samples;

        /**
         * 创建 JFR 方法计数器。
         *
         * @param modId 所属 Mod
         * @param method 完整方法名
         */
        private MethodAccumulator(String modId, String method) {
            this.modId = modId;
            this.method = method;
        }

        /**
         * 转换为 Web 热点行。
         *
         * @return 热点 Map
         */
        private Map<String, Object> snapshot() {
            return Map.of("modId", modId, "method", method, "samples", samples);
        }
    }

    /**
     * 一秒窗口内的事件聚合。
     */
    private static final class TimelineBucket {
        private int cpuSamples;
        private long gcPauseNanos;
        private long allocatedBytes;
        private long waitNanos;
        private long ioNanos;

        /**
         * 转换为 Web 时间线数据点。
         *
         * @param epochSecond 窗口开始秒
         * @return 数据点 Map
         */
        private Map<String, Object> snapshot(long epochSecond) {
            return Map.of("time", epochSecond * 1000, "cpuSamples", cpuSamples,
                    "gcMs", gcPauseNanos / 1_000_000.0, "allocatedMiB", allocatedBytes / 1048576.0,
                    "waitMs", waitNanos / 1_000_000.0, "ioMs", ioNanos / 1_000_000.0);
        }
    }

    /**
     * 整份录制的概览计数器。
     */
    private static final class EventTotals {
        private long events;
        private long cpuSamples;
        private long gcCount;
        private long gcPauseNanos;
        private long maxGcPauseNanos;
        private long allocatedBytes;
        private long waitNanos;
        private long ioNanos;
        private final Map<String, Long> io = new HashMap<>();
        private final Map<String, Long> files = new HashMap<>();
        private final Map<String, Long> allocations = new HashMap<>();
        private Instant startedAt;
        private Instant endedAt;

        /**
         * 更新录制起止时间。
         *
         * @param time 当前事件开始时间
         */
        private void observeTime(Instant time) {
            if (startedAt == null || time.isBefore(startedAt)) {
                startedAt = time;
            }
            if (endedAt == null || time.isAfter(endedAt)) {
                endedAt = time;
            }
        }

        /**
         * 计算录制覆盖时长。
         *
         * @return 秒数，空录制返回零
         */
        private double durationSeconds() {
            return startedAt == null ? 0 : java.time.Duration.between(startedAt, endedAt).toNanos() / 1_000_000_000.0;
        }
    }
}
