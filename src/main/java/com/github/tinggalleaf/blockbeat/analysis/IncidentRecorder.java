package com.github.tinggalleaf.blockbeat.analysis;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.sampler.StackSampler;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

public final class IncidentRecorder implements AutoCloseable {
    private final StackSampler sampler;
    private final Path file;
    private final ExecutorService persistence;
    private final Deque<Map<String, Object>> incidents = new ArrayDeque<>();
    private final AtomicLong total = new AtomicLong();
    private volatile long lastIncidentAt;

    public IncidentRecorder(StackSampler sampler, Path gameDirectory) {
        this.sampler = sampler;
        this.file = gameDirectory.resolve("blockbeat").resolve("incidents.tsv");
        this.persistence = Executors.newSingleThreadExecutor(runnable -> {
            Thread thread = new Thread(runnable, "Blockbeat-Incidents");
            thread.setDaemon(true);
            return thread;
        });
        load();
    }

    public synchronized void record(String kind, long durationNanos, Map<String, Object> context) {
        long threshold = (kind.equals("frame") ? Config.slowFrameMillis() : Config.slowTickMillis()) * 1_000_000L;
        if (durationNanos < threshold || !Config.enabled()) return;
        long now = System.currentTimeMillis();
        Map<String, Object> evidence = sampler.captureIncident(kind.equals("frame") ? "render" : "server");
        Map<String, Object> incident = new LinkedHashMap<>();
        incident.put("id", total.incrementAndGet());
        incident.put("time", now);
        incident.put("kind", kind);
        incident.put("durationMs", durationNanos / 1_000_000.0);
        incident.put("thresholdMs", threshold / 1_000_000.0);
        incident.put("severity", durationNanos >= threshold * 4 ? "critical" : durationNanos >= threshold * 2 ? "high" : "medium");
        incident.put("suspect", evidence.get("suspect"));
        incident.put("stack", evidence.get("stack"));
        incident.put("owners", evidence.get("owners"));
        incident.put("context", context);
        incidents.addFirst(incident);
        lastIncidentAt = now;
        while (incidents.size() > Config.incidentLimit()) incidents.removeLast();
        String encoded = encode(incident);
        boolean compact = total.get() % (Config.incidentLimit() * 2L) == 0;
        List<String> retained = compact ? incidents.stream().map(this::encode).toList() : List.of();
        persistence.execute(() -> write(encoded, retained, compact));
    }

    private void load() {
        if (!Files.isRegularFile(file)) return;
        try {
            List<String> lines = Files.readAllLines(file, StandardCharsets.UTF_8);
            long maximumId = 0;
            int start = Math.max(0, lines.size() - Config.incidentLimit());
            for (int i = lines.size() - 1; i >= start; i--) {
                Map<String, Object> incident = decode(lines.get(i));
                if (incident == null) continue;
                incidents.add(incident);
                maximumId = Math.max(maximumId, ((Number) incident.get("id")).longValue());
                lastIncidentAt = Math.max(lastIncidentAt, ((Number) incident.get("time")).longValue());
            }
            total.set(maximumId);
        } catch (IOException ignored) {}
    }

    private void write(String encoded, List<String> retained, boolean compact) {
        try {
            Files.createDirectories(file.getParent());
            if (compact) {
                List<String> chronological = new ArrayList<>(retained);
                java.util.Collections.reverse(chronological);
                Files.write(file, chronological, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
            } else {
                Files.writeString(file, encoded + System.lineSeparator(), StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            }
        } catch (IOException ignored) {}
    }

    private String encode(Map<String, Object> incident) {
        List<String> values = new ArrayList<>();
        for (String key : List.of("id", "time", "kind", "durationMs", "thresholdMs", "severity", "suspect")) {
            values.add(encodeValue(String.valueOf(incident.get(key))));
        }
        values.add(encodeValue(String.join("\n", (List<String>) incident.get("stack"))));
        return String.join("\t", values);
    }

    private Map<String, Object> decode(String line) {
        try {
            String[] fields = line.split("\t", -1);
            if (fields.length != 8) return null;
            Map<String, Object> incident = new LinkedHashMap<>();
            incident.put("id", Long.parseLong(decodeValue(fields[0])));
            incident.put("time", Long.parseLong(decodeValue(fields[1])));
            incident.put("kind", decodeValue(fields[2]));
            incident.put("durationMs", Double.parseDouble(decodeValue(fields[3])));
            incident.put("thresholdMs", Double.parseDouble(decodeValue(fields[4])));
            incident.put("severity", decodeValue(fields[5]));
            incident.put("suspect", decodeValue(fields[6]));
            String stack = decodeValue(fields[7]);
            incident.put("stack", stack.isEmpty() ? List.of() : List.of(stack.split("\n")));
            incident.put("owners", Map.of());
            incident.put("context", Map.of("restored", true));
            return incident;
        } catch (RuntimeException exception) { return null; }
    }

    private String encodeValue(String value) { return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8)); }
    private String decodeValue(String value) { return new String(Base64.getUrlDecoder().decode(value), StandardCharsets.UTF_8); }

    public synchronized Map<String, Object> snapshot() {
        List<Map<String, Object>> recent = new ArrayList<>(incidents);
        long critical = recent.stream().filter(item -> item.get("severity").equals("critical")).count();
        return Map.of("total", total.get(), "lastIncidentAt", lastIncidentAt, "critical", critical,
                "retained", recent.size(), "limit", Config.incidentLimit(), "items", recent,
                "persistent", true, "file", file.toString());
    }

    public synchronized void clear() {
        incidents.clear();
        total.set(0);
        lastIncidentAt = 0;
        persistence.execute(() -> { try { Files.deleteIfExists(file); } catch (IOException ignored) {} });
    }

    @Override public void close() {
        persistence.shutdown();
        try { persistence.awaitTermination(2, TimeUnit.SECONDS); } catch (InterruptedException exception) { Thread.currentThread().interrupt(); }
    }
}
