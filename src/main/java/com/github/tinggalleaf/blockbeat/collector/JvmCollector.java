package com.github.tinggalleaf.blockbeat.collector;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.core.SampleHistory;
import com.github.tinggalleaf.blockbeat.core.TimedSample;

import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.lang.management.MemoryMXBean;
import java.lang.management.MemoryUsage;
import java.lang.management.ThreadMXBean;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public final class JvmCollector implements AutoCloseable {
    private final SampleHistory history;
    private final ScheduledExecutorService executor;
    private final MemoryMXBean memory = ManagementFactory.getMemoryMXBean();
    private final ThreadMXBean threads = ManagementFactory.getThreadMXBean();
    private volatile Map<String, Object> latest = Map.of();
    private long lastGcCount;
    private long lastGcTime;

    public JvmCollector(SampleHistory history) {
        this.history = history;
        this.executor = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "Blockbeat-JVM");
            thread.setDaemon(true);
            return thread;
        });
        this.executor.scheduleAtFixedRate(this::sampleSafely, 0, 1, TimeUnit.SECONDS);
    }

    private void sampleSafely() {
        try { sample(); } catch (Throwable ignored) {}
    }

    private void sample() {
        MemoryUsage heap = memory.getHeapMemoryUsage();
        MemoryUsage nonHeap = memory.getNonHeapMemoryUsage();
        long gcCount = 0;
        long gcTime = 0;
        for (GarbageCollectorMXBean collector : ManagementFactory.getGarbageCollectorMXBeans()) {
            gcCount += Math.max(0, collector.getCollectionCount());
            gcTime += Math.max(0, collector.getCollectionTime());
        }
        long deltaTime = Math.max(0, gcTime - lastGcTime);
        long deltaCount = Math.max(0, gcCount - lastGcCount);
        lastGcCount = gcCount;
        lastGcTime = gcTime;
        double cpu = ManagementFactory.getPlatformMXBean(com.sun.management.OperatingSystemMXBean.class).getProcessCpuLoad();
        Map<String, Object> values = new LinkedHashMap<>();
        values.put("heapUsed", heap.getUsed());
        values.put("heapCommitted", heap.getCommitted());
        values.put("heapMax", heap.getMax());
        values.put("nonHeapUsed", nonHeap.getUsed());
        values.put("gcCount", gcCount);
        values.put("gcTimeMs", gcTime);
        values.put("recentGcCount", deltaCount);
        values.put("recentGcMs", deltaTime);
        values.put("processCpu", Math.max(0, cpu));
        values.put("threads", threads.getThreadCount());
        values.put("peakThreads", threads.getPeakThreadCount());
        values.put("loadedClasses", threads.getClass().getName().isEmpty() ? 0 : ManagementFactory.getClassLoadingMXBean().getLoadedClassCount());
        values.put("gcPressure", Math.min(100, deltaTime / 10.0));
        values.put("points", List.of());
        latest = values;
        history.add(new TimedSample(System.currentTimeMillis(), heap.getUsed(), deltaTime >= Config.slowTickMillis()));
    }

    public Map<String, Object> snapshot() {
        Map<String, Object> result = new LinkedHashMap<>(latest);
        result.put("points", history.snapshot().stream().map(sample -> Map.of("time", sample.timestamp(), "bytes", sample.durationNanos(), "slow", sample.slow())).toList());
        return result;
    }

    public void clear() { history.clear(); }

    @Override public void close() { executor.shutdownNow(); }
}
