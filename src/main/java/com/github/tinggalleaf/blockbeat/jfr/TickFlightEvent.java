package com.github.tinggalleaf.blockbeat.jfr;

import jdk.jfr.Event;
import jdk.jfr.Label;
import jdk.jfr.Name;
import jdk.jfr.Timespan;

/**
 * 自定义 JFR Tick 事件，仅在外部或 Blockbeat 录制启用时写入。
 */
@Name("blockbeat.ServerTick")
@Label("Blockbeat 服务端 Tick")
public final class TickFlightEvent extends Event {
    @Label("耗时（纳秒）")
    @Timespan
    private long durationNanos;

    @Label("慢 Tick")
    private boolean slow;

    /**
     * 向当前 JFR 录制写入一次 Tick；未录制时 shouldCommit 会快速返回。
     *
     * @param durationNanos Tick 纳秒耗时
     * @param slow 是否超过慢 Tick 阈值
     */
    public static void record(long durationNanos, boolean slow) {
        TickFlightEvent event = new TickFlightEvent();
        if (!event.shouldCommit()) {
            return;
        }
        event.durationNanos = durationNanos;
        event.slow = slow;
        event.commit();
    }
}
