package com.github.tinggalleaf.blockbeat.collector;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.analysis.IncidentRecorder;
import com.github.tinggalleaf.blockbeat.core.SampleHistory;
import com.github.tinggalleaf.blockbeat.core.TimedSample;
import com.github.tinggalleaf.blockbeat.jfr.TickFlightEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

import java.util.List;
import java.util.Map;

public final class TickCollector {
    private final SampleHistory history;
    private final IncidentRecorder incidents;
    private long startedAt;
    private volatile long currentMillis;

    public TickCollector(SampleHistory history, IncidentRecorder incidents) {
        this.history = history;
        this.incidents = incidents;
    }

    @SubscribeEvent
    public void onServerTick(TickEvent.ServerTickEvent event) {
        if (!Config.enabled()) return;
        if (event.phase == TickEvent.Phase.START) {
            startedAt = System.nanoTime();
            return;
        }
        long duration = System.nanoTime() - startedAt;
        currentMillis = (long) (duration / 1_000_000.0);
        boolean slow = duration >= Config.slowTickMillis() * 1_000_000L;
        history.add(new TimedSample(System.currentTimeMillis(), duration, slow));
        if (slow) incidents.record("tick", duration, Map.of("mspt", duration / 1_000_000.0));
        TickFlightEvent.record(duration, slow);
    }

    public List<TimedSample> samples() { return history.snapshot(); }
    public void clear() { history.clear(); }
    public long currentMillis() { return currentMillis; }
}
