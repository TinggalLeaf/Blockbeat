package com.github.tinggalleaf.blockbeat.attribution;

import java.util.Locale;
import java.util.Map;

public final class WorkClassifier {
    private static final Map<String, String> LABELS = Map.ofEntries(
            Map.entry("render", "渲染管线"), Map.entry("particles", "粒子与特效"),
            Map.entry("chunk", "区块生成与网格"), Map.entry("io", "存档与 I/O"),
            Map.entry("entity", "实体与方块实体"), Map.entry("redstone", "红石逻辑"),
            Map.entry("lighting", "光照更新"), Map.entry("gc", "JVM / GC"),
            Map.entry("network", "网络"), Map.entry("other", "其他逻辑"));

    private WorkClassifier() {}

    public static String category(String className, String methodName) {
        String value = (className + "." + methodName).toLowerCase(Locale.ROOT);
        if (contains(value, "particle", "effect", "glow", "shader", "postchain")) return "particles";
        if (contains(value, "render", "model", "baked", "texture", "bufferbuilder", "vertex", "frustum", "glpipeline", "iris", "oculus")) return "render";
        if (contains(value, "light", "lighting", "skybrightness")) return "lighting";
        if (contains(value, "redstone", "wire", "diode", "comparator", "piston")) return "redstone";
        if (contains(value, "chunk", "worldgen", "structure", "noise", "heightmap", "lod", "distant horizons")) return "chunk";
        if (contains(value, "regionfile", "chunkstorage", "entitystorage", "nbt", "save", "load", "fileinput", "fileoutput", "files.", "socket", "io.")) return "io";
        if (contains(value, "entity", "tileentity", "blockentity", "pathfinding", "navigation")) return "entity";
        if (contains(value, "gc", "garbage", "memory")) return "gc";
        if (contains(value, "network", "connection", "packet")) return "network";
        return "other";
    }

    public static String label(String category) { return LABELS.getOrDefault(category, category); }

    private static boolean contains(String value, String... terms) {
        for (String term : terms) if (value.contains(term)) return true;
        return false;
    }
}
