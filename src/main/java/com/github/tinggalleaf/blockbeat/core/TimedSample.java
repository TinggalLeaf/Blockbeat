package com.github.tinggalleaf.blockbeat.core;

/**
 * 不可变的单次时间测量样本，时间戳使用 Unix 毫秒，耗时使用纳秒。
 *
 * @param timestamp 样本产生时间
 * @param durationNanos 本次测量耗时
 * @param slow 是否超过慢样本阈值
 */
public record TimedSample(long timestamp, long durationNanos, boolean slow) {
    /**
     * 将纳秒耗时转换为毫秒。
     *
     * @return 毫秒耗时
     */
    public double durationMillis() {
        return durationNanos / 1_000_000.0;
    }
}
