package com.github.tinggalleaf.blockbeat.sampler;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.attribution.ModAttributor;
import com.github.tinggalleaf.blockbeat.attribution.WorkClassifier;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

public final class StackSampler implements AutoCloseable {
    private final ModAttributor attributor;
    private final ScheduledExecutorService executor;
    private final Map<String, HotMethod> methods = new ConcurrentHashMap<>();
    private final Map<String, AtomicLong> modSamples = new ConcurrentHashMap<>();
    private final Map<String, AtomicLong> categorySamples = new ConcurrentHashMap<>();
    private final AtomicLong samples = new AtomicLong();
    private final Map<String, Thread> targets = new ConcurrentHashMap<>();
    private volatile boolean running;
    private volatile boolean continuous;
    private volatile long startedAt;
    private ScheduledFuture<?> sampleTask;
    private ScheduledFuture<?> stopTask;

    public StackSampler(ModAttributor attributor) {
        this.attributor = attributor;
        this.executor = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "Blockbeat-Sampler");
            thread.setDaemon(true);
            return thread;
        });
    }

    public void observeThread(String name, Thread thread) { targets.put(name, thread); }
    public void observeThread(Thread thread) { observeThread("server", thread); }

    public synchronized boolean start(int seconds) {
        if (running || targets.isEmpty()) return false;
        begin(false);
        stopTask = executor.schedule(this::stop, seconds, TimeUnit.SECONDS);
        return true;
    }

    public synchronized boolean startContinuous() {
        if (running || targets.isEmpty()) return false;
        begin(true);
        return true;
    }

    private void begin(boolean continuous) {
        clear();
        startedAt = System.currentTimeMillis();
        running = true;
        this.continuous = continuous;
        sampleTask = executor.scheduleAtFixedRate(this::captureSafely, 0, Config.sampleIntervalMillis(), TimeUnit.MILLISECONDS);
    }

    public synchronized void stop() {
        running = false;
        continuous = false;
        if (sampleTask != null) sampleTask.cancel(false);
        if (stopTask != null) stopTask.cancel(false);
        sampleTask = null;
        stopTask = null;
    }

    private void captureSafely() {
        if (!running) return;
        try { captureAll(); } catch (Throwable ignored) {}
    }

    private void captureAll() {
        for (Map.Entry<String, Thread> target : targets.entrySet()) {
            Thread thread = target.getValue();
            if (thread != null && thread.isAlive()) capture(thread.getStackTrace(), target.getKey());
        }
    }

    public Map<String, Object> captureIncident(String threadName) {
        Thread thread = targets.get(threadName);
        if (thread == null) thread = targets.get("server");
        List<String> stack = new ArrayList<>();
        Map<String, Long> owners = new LinkedHashMap<>();
        if (thread != null) {
            for (StackTraceElement frame : thread.getStackTrace()) {
                String owner = attributor.identify(frame.getClassName());
                stack.add(frame.getClassName() + "." + frame.getMethodName() + " (" + frame.getFileName() + ":" + frame.getLineNumber() + ")");
                if (!owner.equals("jdk") && !owner.equals("unknown")) owners.merge(owner, 1L, Long::sum);
            }
        }
        String suspect = owners.entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey).orElse("unknown");
        return Map.of("stack", stack, "owners", owners, "suspect", suspect);
    }

    private void capture(StackTraceElement[] stack, String threadName) {
        samples.incrementAndGet();
        String primaryOwner = "unknown";
        boolean selfRecorded = false;
        for (StackTraceElement frame : stack) {
            String owner = attributor.identify(frame.getClassName());
            if (owner.equals("jdk")) continue;
            if (primaryOwner.equals("unknown") && !owner.equals("unknown")) primaryOwner = owner;
            String category = WorkClassifier.category(frame.getClassName(), frame.getMethodName());
            String key = owner + "|" + category + "|" + threadName + "|" + frame.getClassName() + "." + frame.getMethodName();
            HotMethod method = methods.computeIfAbsent(key, ignored -> new HotMethod(owner, category, threadName, frame.getClassName() + "." + frame.getMethodName()));
            method.hits.incrementAndGet();
            if (!selfRecorded && !owner.equals("unknown")) {
                method.selfHits.incrementAndGet();
                modSamples.computeIfAbsent(owner, ignored -> new AtomicLong()).incrementAndGet();
                categorySamples.computeIfAbsent(category, ignored -> new AtomicLong()).incrementAndGet();
                selfRecorded = true;
            }
        }
    }

    public List<Hotspot> hotspots(int limit) {
        long total = Math.max(1, samples.get());
        return methods.values().stream()
                .sorted(Comparator.comparingLong((HotMethod method) -> method.selfHits.get()).reversed())
                .limit(limit)
                .map(method -> new Hotspot(method.owner, method.category, method.threadName, method.name, method.hits.get(),
                        method.hits.get() * 100.0 / total, method.hits.get() * Config.sampleIntervalMillis(),
                        method.selfHits.get() * Config.sampleIntervalMillis(), method.selfHits.get() * 100.0 / total))
                .toList();
    }

    public Map<String, Object> snapshot() {
        long total = Math.max(1, samples.get());
        List<Map<String, Object>> mods = modSamples.entrySet().stream()
                .sorted(Map.Entry.<String, AtomicLong>comparingByValue(Comparator.comparingLong(AtomicLong::get)).reversed())
                .map(entry -> Map.<String, Object>of("modId", entry.getKey(), "samples", entry.getValue().get(),
                        "percentage", entry.getValue().get() * 100.0 / total,
                        "estimatedMillis", entry.getValue().get() * (long) Config.sampleIntervalMillis())).toList();
        List<Map<String, Object>> categories = categorySamples.entrySet().stream()
                .sorted(Map.Entry.<String, AtomicLong>comparingByValue(Comparator.comparingLong(AtomicLong::get)).reversed())
                .map(entry -> Map.<String, Object>of("category", entry.getKey(), "label", WorkClassifier.label(entry.getKey()),
                        "samples", entry.getValue().get(), "percentage", entry.getValue().get() * 100.0 / total)).toList();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("running", running);
        result.put("continuous", continuous);
        result.put("samples", samples.get());
        result.put("startedAt", startedAt);
        result.put("hotspots", hotspots(100));
        result.put("mods", mods);
        result.put("categories", categories);
        result.put("threads", targets.keySet().stream().sorted().toList());
        return result;
    }

    public boolean isRunning() { return running; }
    public long sampleCount() { return samples.get(); }
    public long startedAt() { return startedAt; }
    public void clear() { methods.clear(); modSamples.clear(); categorySamples.clear(); samples.set(0); }
    @Override public void close() { stop(); executor.shutdownNow(); targets.clear(); }

    private static final class HotMethod {
        private final String owner;
        private final String category;
        private final String threadName;
        private final String name;
        private final AtomicLong hits = new AtomicLong();
        private final AtomicLong selfHits = new AtomicLong();
        private HotMethod(String owner, String category, String threadName, String name) {
            this.owner = owner;
            this.category = category;
            this.threadName = threadName;
            this.name = name;
        }
    }

    public record Hotspot(String modId, String category, String threadName, String method, long hits, double percentage,
                          double estimatedMillis, double selfMillis, double selfPercentage) {}
}
