package com.github.tinggalleaf.blockbeat.core;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * 固定容量的线程安全时间序列，容量耗尽后覆盖最旧样本，避免监控自身造成内存增长。
 */
public final class SampleHistory {
    private final TimedSample[] samples;
    private final AtomicLong sequence = new AtomicLong();
    private long cursor;

    /**
     * 创建固定容量历史序列。
     *
     * @param capacity 最大样本数
     */
    public SampleHistory(int capacity) {
        this.samples = new TimedSample[capacity];
    }

    /**
     * 追加一个样本；该方法只会由对应游戏线程调用。
     *
     * @param sample 新样本
     */
    public synchronized void add(TimedSample sample) {
        samples[(int) (cursor++ % samples.length)] = sample;
        sequence.incrementAndGet();
    }

    /**
     * 按时间顺序复制当前有效样本，复制过程不暴露内部数组。
     *
     * @return 从旧到新的样本列表
     */
    public synchronized List<TimedSample> snapshot() {
        int size = size();
        List<TimedSample> result = new ArrayList<>(size);
        long start = cursor - size;
        for (long i = start; i < cursor; i++) {
            result.add(samples[(int) (i % samples.length)]);
        }
        return result;
    }

    /**
     * 清空所有样本并重置写入位置。
     */
    public synchronized void clear() {
        cursor = 0;
        for (int i = 0; i < samples.length; i++) {
            samples[i] = null;
        }
    }

    /**
     * 返回当前有效样本数量。
     *
     * @return 有效样本数
     */
    public synchronized int size() {
        return (int) Math.min(cursor, samples.length);
    }

    /**
     * 返回单调递增的写入序号，供前端判断数据是否变化。
     *
     * @return 写入序号
     */
    public long sequence() {
        return sequence.get();
    }
}
