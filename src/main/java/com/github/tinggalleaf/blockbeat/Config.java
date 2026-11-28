package com.github.tinggalleaf.blockbeat;

import net.minecraftforge.common.ForgeConfigSpec;

public final class Config {
    private static final ForgeConfigSpec.Builder BUILDER = new ForgeConfigSpec.Builder();
    private static final ForgeConfigSpec.BooleanValue ENABLED = BUILDER.comment("是否采集性能指标。").define("monitor.enabled", true);
    private static final ForgeConfigSpec.BooleanValue WEB_ENABLED = BUILDER.comment("是否启用回环 Web 面板。").define("web.enabled", true);
    private static final ForgeConfigSpec.IntValue PORT = BUILDER.comment("本地 Web 面板端口，仅绑定 127.0.0.1。").defineInRange("web.port", 8757, 1024, 65535);
    private static final ForgeConfigSpec.IntValue HISTORY = BUILDER.comment("每种时间序列保留的样本数。").defineInRange("collector.historySize", 1200, 120, 12000);
    private static final ForgeConfigSpec.IntValue SLOW_TICK = BUILDER.comment("慢 Tick 阈值（毫秒）。").defineInRange("collector.slowTickMillis", 50, 10, 1000);
    private static final ForgeConfigSpec.IntValue SLOW_FRAME = BUILDER.comment("卡顿帧阈值（毫秒）。").defineInRange("collector.slowFrameMillis", 50, 16, 2000);
    private static final ForgeConfigSpec.IntValue INCIDENTS = BUILDER.comment("保留的卡顿事件数量。").defineInRange("collector.incidentLimit", 100, 10, 500);
    private static final ForgeConfigSpec.IntValue SAMPLE_INTERVAL = BUILDER.comment("主线程栈采样间隔（毫秒）。").defineInRange("sampler.intervalMillis", 20, 10, 1000);
    private static final ForgeConfigSpec.IntValue SAMPLE_SECONDS = BUILDER.comment("手动深度采样默认秒数。").defineInRange("sampler.defaultSeconds", 30, 5, 600);
    private static final ForgeConfigSpec.BooleanValue AUTO_SAMPLE = BUILDER.comment("持续低开销采样客户端与服务端主线程。").define("sampler.autoStart", true);
    private static final ForgeConfigSpec.IntValue REFRESH = BUILDER.comment("面板推荐刷新间隔（毫秒）。").defineInRange("web.refreshMillis", 1000, 250, 10000);
    public static final ForgeConfigSpec SPEC = BUILDER.build();

    private Config() {}

    public static boolean enabled() { return ENABLED.get(); }
    public static boolean webEnabled() { return WEB_ENABLED.get(); }
    public static int port() { return PORT.get(); }
    public static int historySize() { return HISTORY.get(); }
    public static int slowTickMillis() { return SLOW_TICK.get(); }
    public static int slowFrameMillis() { return SLOW_FRAME.get(); }
    public static int incidentLimit() { return INCIDENTS.get(); }
    public static int sampleIntervalMillis() { return SAMPLE_INTERVAL.get(); }
    public static int defaultSampleSeconds() { return SAMPLE_SECONDS.get(); }
    public static boolean autoSample() { return AUTO_SAMPLE.get(); }
    public static int refreshMillis() { return REFRESH.get(); }

    public static synchronized void set(String key, boolean value) {
        switch (key) {
            case "enabled" -> ENABLED.set(value);
            case "webEnabled" -> WEB_ENABLED.set(value);
            case "autoSample" -> AUTO_SAMPLE.set(value);
            default -> throw new IllegalArgumentException("未知配置项：" + key);
        }
        ENABLED.save();
        WEB_ENABLED.save();
        AUTO_SAMPLE.save();
    }

    public static synchronized void set(String key, int value) {
        switch (key) {
            case "slowTickMillis" -> SLOW_TICK.set(Math.max(10, Math.min(1000, value)));
            case "slowFrameMillis" -> SLOW_FRAME.set(Math.max(16, Math.min(2000, value)));
            case "refreshMillis" -> REFRESH.set(Math.max(250, Math.min(10000, value)));
            case "port" -> PORT.set(Math.max(1024, Math.min(65535, value)));
            case "historySize" -> HISTORY.set(Math.max(120, Math.min(12000, value)));
            case "sampleIntervalMillis" -> SAMPLE_INTERVAL.set(Math.max(10, Math.min(1000, value)));
            case "defaultSampleSeconds" -> SAMPLE_SECONDS.set(Math.max(5, Math.min(600, value)));
            case "incidentLimit" -> INCIDENTS.set(Math.max(10, Math.min(500, value)));
            default -> throw new IllegalArgumentException("未知配置项：" + key);
        }
        SLOW_TICK.save();
        SLOW_FRAME.save();
        REFRESH.save();
        PORT.save();
        HISTORY.save();
        SAMPLE_INTERVAL.save();
        SAMPLE_SECONDS.save();
        INCIDENTS.save();
    }
}
