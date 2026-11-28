package com.github.tinggalleaf.blockbeat.collector;

import net.minecraft.client.Minecraft;
import net.minecraft.client.OptionInstance;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class ClientEnvironmentCollector {
    public Map<String, Object> snapshot() {
        Minecraft minecraft = Minecraft.getInstance();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("available", minecraft != null);
        if (minecraft == null) return result;
        result.put("renderDistance", value(minecraft.options.renderDistance()));
        result.put("simulationDistance", value(minecraft.options.simulationDistance()));
        result.put("graphicsMode", value(minecraft.options.graphicsMode()));
        result.put("particles", value(minecraft.options.particles()));
        result.put("frameLimit", value(minecraft.options.framerateLimit()));
        result.put("vsync", value(minecraft.options.enableVsync()));
        result.put("resourcePacks", List.copyOf(minecraft.getResourcePackRepository().getSelectedIds()));
        result.put("level", minecraft.level == null ? "菜单" : minecraft.level.dimension().location().toString());
        result.put("gpuHint", "光影与 LOD Mod 通过栈热点归因；具体 GPU Pass 需对应 Mod 的 profiler 支持");
        return result;
    }

    private Object value(OptionInstance<?> option) { return option.get().toString(); }
}
