package com.github.tinggalleaf.blockbeat.jfr;

import jdk.jfr.Configuration;
import jdk.jfr.Recording;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.ParseException;
import java.time.Instant;

/**
 * 管理有界 JFR profile 录制，文件保存在游戏目录的 blockbeat 子目录。
 */
public final class JfrRecordingService implements AutoCloseable {
    private final Path outputDirectory;
    private Recording recording;
    private Path currentFile;

    /**
     * 创建录制服务。
     *
     * @param gameDirectory 当前游戏工作目录
     */
    public JfrRecordingService(Path gameDirectory) {
        this.outputDirectory = gameDirectory.resolve("blockbeat");
    }

    /**
     * 启动 JDK profile 模板录制，限制最长保留时间和最大文件大小。
     *
     * @return 已启动则为 true，已有录制则为 false
     * @throws IOException 配置或目标目录不可用时抛出
     * @throws ParseException JDK 配置解析失败时抛出
     */
    public synchronized boolean start() throws IOException, ParseException {
        if (recording != null) {
            return false;
        }
        Files.createDirectories(outputDirectory);
        recording = new Recording(Configuration.getConfiguration("profile"));
        recording.setName("Blockbeat " + Instant.now());
        recording.setMaxAge(java.time.Duration.ofHours(1));
        recording.setMaxSize(128 * 1024 * 1024L);
        currentFile = outputDirectory.resolve("blockbeat-" + System.currentTimeMillis() + ".jfr");
        recording.setDestination(currentFile);
        recording.start();
        return true;
    }

    /**
     * 停止录制并返回生成的 JFR 文件路径。
     *
     * @return 文件路径；没有活动录制时返回 null
     */
    public synchronized Path stop() {
        if (recording == null) {
            return null;
        }
        recording.stop();
        recording.close();
        recording = null;
        return currentFile;
    }

    /**
     * 返回是否存在活动录制。
     *
     * @return 录制状态
     */
    public synchronized boolean isRecording() {
        return recording != null;
    }

    /**
     * 返回本次输出文件位置。
     *
     * @return JFR 文件路径
     */
    public synchronized Path currentFile() {
        return currentFile;
    }

    /**
     * 关闭服务并确保录制资源释放。
     */
    @Override
    public void close() {
        stop();
    }
}
