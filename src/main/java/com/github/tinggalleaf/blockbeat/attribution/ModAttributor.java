package com.github.tinggalleaf.blockbeat.attribution;

import net.minecraftforge.fml.ModList;
import net.minecraftforge.forgespi.language.IModInfo;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 根据类的代码来源 JAR 匹配 Forge Mod 元数据，并缓存每个类的归属结果。
 */
public final class ModAttributor {
    private final Map<String, String> classCache = new ConcurrentHashMap<>();
    private final Map<Path, String> sourceOwners = new ConcurrentHashMap<>();

    /**
     * 初始化 Mod 文件索引；应在 Forge 已完成 Mod 发现后调用。
     */
    public ModAttributor() {
        refresh();
    }

    /**
     * 重新读取 Mod 文件列表并清空旧归属缓存。
     */
    public void refresh() {
        sourceOwners.clear();
        classCache.clear();
        for (IModInfo mod : ModList.get().getMods()) {
            Path path = mod.getOwningFile().getFile().getFilePath();
            if (path != null) {
                sourceOwners.put(path.toAbsolutePath().normalize(), mod.getModId());
            }
        }
    }

    /**
     * 识别类名所属 Mod，不会初始化被检查的类。
     *
     * @param className Java 二进制类名
     * @return Mod ID、minecraft、jdk 或 unknown
     */
    public String identify(String className) {
        String cached = classCache.get(className);
        if (cached != null) {
            return cached;
        }
        String result = identifyUncached(className);
        classCache.putIfAbsent(className, result);
        return result;
    }

    /**
     * 执行首次类归属判断，优先识别 JDK 与原版，再检查代码来源。
     *
     * @param className Java 二进制类名
     * @return 识别结果
     */
    private String identifyUncached(String className) {
        if (className.startsWith("java.") || className.startsWith("javax.") || className.startsWith("jdk.")) {
            return "jdk";
        }
        if (className.startsWith("net.minecraft.")) {
            return "minecraft";
        }
        try {
            Class<?> type = Class.forName(className, false, Thread.currentThread().getContextClassLoader());
            if (type.getProtectionDomain() == null || type.getProtectionDomain().getCodeSource() == null) {
                return "unknown";
            }
            URI location = type.getProtectionDomain().getCodeSource().getLocation().toURI();
            Path path = Path.of(location).toAbsolutePath().normalize();
            return sourceOwners.getOrDefault(path, Files.isDirectory(path) ? "development" : "unknown");
        } catch (Throwable ignored) {
            return "unknown";
        }
    }

    /**
     * 返回按 Mod ID 排序的已安装 Mod 描述，用于网页兼容性清单。
     *
     * @return Mod 元数据列表
     */
    public List<ModDescriptor> installedMods() {
        List<ModDescriptor> result = new ArrayList<>();
        for (IModInfo mod : ModList.get().getMods()) {
            result.add(new ModDescriptor(mod.getModId(), mod.getDisplayName(), mod.getVersion().toString()));
        }
        result.sort(Comparator.comparing(ModDescriptor::modId));
        return result;
    }

    /**
     * 不可变的 Mod 展示信息。
     *
     * @param modId 唯一 Mod ID
     * @param displayName 展示名称
     * @param version 版本号
     */
    public record ModDescriptor(String modId, String displayName, String version) {
    }
}
