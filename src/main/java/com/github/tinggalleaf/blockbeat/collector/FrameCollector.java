package com.github.tinggalleaf.blockbeat.collector;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.analysis.IncidentRecorder;
import com.github.tinggalleaf.blockbeat.core.SampleHistory;
import com.github.tinggalleaf.blockbeat.core.TimedSample;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

import java.util.List;
import java.util.Map;

public final class FrameCollector {
    private final SampleHistory history;
    private final IncidentRecorder incidents;
    private long previousFrame;
    private volatile double currentFps;

    public FrameCollector(SampleHistory history, IncidentRecorder incidents) {
        this.history = history;
        this.incidents = incidents;
    }

    @SubscribeEvent
    public void onRenderTick(TickEvent.RenderTickEvent event) {
        if (event.phase != TickEvent.Phase.START || !Config.enabled()) return;
        long now = System.nanoTime();
        if (previousFrame != 0) {
            long duration = now - previousFrame;
            history.add(new TimedSample(System.currentTimeMillis(), duration, duration >= Config.slowFrameMillis() * 1_000_000L));
            currentFps = 1_000_000_000.0 / duration;
            if (duration >= Config.slowFrameMillis() * 1_000_000L) {
                incidents.record("frame", duration, Map.of("fps", currentFps));
            }
        }
        previousFrame = now;
    }

    public List<TimedSample> samples() { return history.snapshot(); }
    public void clear() { history.clear(); previousFrame = 0; }
    public double currentFps() { return currentFps; }
}
