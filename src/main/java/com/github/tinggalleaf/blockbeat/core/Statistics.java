package com.github.tinggalleaf.blockbeat.core;

import java.util.List;

/**
 * 时间序列统计工具，统一计算 Web 面板需要的概览指标。
 */
public final class Statistics {
    private Statistics() {
    }

    /**
     * 计算样本平均耗时。
     *
     * @param samples 时间序列
     * @return 平均纳秒耗时，空序列返回零
     */
    public static double averageNanos(List<TimedSample> samples) {
        return samples.stream().mapToLong(TimedSample::durationNanos).average().orElse(0);
    }

    /**
     * 计算指定百分位的耗时，使用最近秩方法。
     *
     * @param samples 时间序列
     * @param percentile 0 到 1 之间的百分位
     * @return 百分位纳秒耗时，空序列返回零
     */
    public static double percentileNanos(List<TimedSample> samples, double percentile) {
        if (samples.isEmpty()) {
            return 0;
        }
        long[] values = samples.stream().mapToLong(TimedSample::durationNanos).sorted().toArray();
        int index = Math.min(values.length - 1, (int) Math.ceil(values.length * percentile) - 1);
        return values[Math.max(0, index)];
    }

    /**
     * 返回序列中的最大纳秒耗时。
     *
     * @param samples 时间序列
     * @return 最大耗时，空序列返回零
     */
    public static long maxNanos(List<TimedSample> samples) {
        return samples.stream().mapToLong(TimedSample::durationNanos).max().orElse(0);
    }

    /**
     * 统计序列中的慢样本数。
     *
     * @param samples 时间序列
     * @return 超过阈值的样本数量
     */
    public static long slowCount(List<TimedSample> samples) {
        return samples.stream().filter(TimedSample::slow).count();
    }
}
