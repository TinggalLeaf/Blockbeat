package com.github.tinggalleaf.blockbeat.collector;

import com.github.tinggalleaf.blockbeat.Config;
import com.github.tinggalleaf.blockbeat.core.SampleHistory;
import com.github.tinggalleaf.blockbeat.core.Statistics;
import com.github.tinggalleaf.blockbeat.core.TimedSample;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.registries.ForgeRegistries;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 采集各世界维度的 Tick 耗时，并每秒汇总实体、方块实体、玩家和注册 Mod 分布。
 */
public final class WorldCollector {
    private final Map<String, SampleHistory> histories = new ConcurrentHashMap<>();
    private final Map<String, Long> startedAt = new ConcurrentHashMap<>();
    private volatile List<Map<String, Object>> worlds = List.of();
    private volatile List<Map<String, Object>> entitiesByMod = List.of();
    private volatile List<Map<String, Object>> blockEntitiesByMod = List.of();
    private volatile List<Map<String, Object>> blockEntityTypes = List.of();
    private volatile int blockEntities;
    private volatile int entities;
    private volatile int loadedChunks;
    private volatile int players;

    /**
     * 在维度 Tick 开始和结束处计算耗时，并写入该维度独立的环形缓冲。
     *
     * @param event Forge 世界 Tick 事件
     */
    @SubscribeEvent
    public void onLevelTick(TickEvent.LevelTickEvent event) {
        if (!(event.level instanceof ServerLevel level)) {
            return;
        }
        String dimension = level.dimension().location().toString();
        if (event.phase == TickEvent.Phase.START) {
            startedAt.put(dimension, System.nanoTime());
            return;
        }
        Long start = startedAt.remove(dimension);
        if (start == null) {
            return;
        }
        long duration = System.nanoTime() - start;
        boolean slow = duration >= Config.slowTickMillis() * 1_000_000L;
        histories.computeIfAbsent(dimension, ignored -> new SampleHistory(Config.historySize()))
                .add(new TimedSample(System.currentTimeMillis(), duration, slow));
    }

    /**
     * 汇总一次服务端所有维度；由调用方控制为每秒执行一次。
     *
     * @param server 当前服务端
     */
    public void sample(MinecraftServer server) {
        List<Map<String, Object>> dimensionRows = new ArrayList<>();
        Map<String, Integer> modEntities = new HashMap<>();
        Map<String, Integer> modBlockEntities = new HashMap<>();
        Map<String, Integer> blockEntityTypeCounts = new HashMap<>();
        int entityCount = 0;
        int blockEntityCount = 0;
        int chunkCount = 0;
        for (ServerLevel level : server.getAllLevels()) {
            String dimension = level.dimension().location().toString();
            int dimensionEntities = 0;
            for (Entity entity : level.getEntities().getAll()) {
                dimensionEntities++;
                ResourceLocation id = ForgeRegistries.ENTITY_TYPES.getKey(entity.getType());
                String modId = id == null ? "unknown" : id.getNamespace();
                modEntities.merge(modId, 1, Integer::sum);
            }
            int dimensionBlockEntities = 0;
            for (net.minecraft.world.level.block.entity.TickingBlockEntity ticker : level.blockEntityTickers) {
                if (ticker.isRemoved()) continue;
                BlockEntity blockEntity = level.getBlockEntity(ticker.getPos());
                if (blockEntity == null) continue;
                ResourceLocation id = ForgeRegistries.BLOCK_ENTITY_TYPES.getKey(blockEntity.getType());
                String type = id == null ? ticker.getType() : id.toString();
                String modId = id == null ? "unknown" : id.getNamespace();
                blockEntityTypeCounts.merge(type, 1, Integer::sum);
                modBlockEntities.merge(modId, 1, Integer::sum);
                dimensionBlockEntities++;
            }
            int dimensionChunks = level.getChunkSource().getLoadedChunksCount();
            List<TimedSample> samples = histories.getOrDefault(dimension, new SampleHistory(1)).snapshot();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("dimension", dimension);
            row.put("averageMs", Statistics.averageNanos(samples) / 1_000_000.0);
            row.put("p95Ms", Statistics.percentileNanos(samples, 0.95) / 1_000_000.0);
            row.put("maxMs", Statistics.maxNanos(samples) / 1_000_000.0);
            row.put("entities", dimensionEntities);
            row.put("blockEntities", dimensionBlockEntities);
            row.put("loadedChunks", dimensionChunks);
            dimensionRows.add(row);
            entityCount += dimensionEntities;
            blockEntityCount += dimensionBlockEntities;
            chunkCount += dimensionChunks;
        }
        worlds = dimensionRows;
        entitiesByMod = modEntities.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder()))
                .map(entry -> Map.<String, Object>of("modId", entry.getKey(), "entities", entry.getValue()))
                .toList();
        blockEntitiesByMod = modBlockEntities.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder()))
                .map(entry -> Map.<String, Object>of("modId", entry.getKey(), "blockEntities", entry.getValue())).toList();
        blockEntityTypes = blockEntityTypeCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder()))
                .map(entry -> Map.<String, Object>of("type", entry.getKey(), "count", entry.getValue(),
                        "modId", entry.getKey().contains(":") ? entry.getKey().substring(0, entry.getKey().indexOf(':')) : "unknown")).toList();
        entities = entityCount;
        blockEntities = blockEntityCount;
        loadedChunks = chunkCount;
        players = server.getPlayerList().getPlayerCount();
    }

    /**
     * 返回最新维度统计列表。
     *
     * @return 分维度性能行
     */
    public List<Map<String, Object>> worlds() {
        return worlds;
    }

    /**
     * 返回实体注册命名空间分布。
     *
     * @return 按实体数降序的 Mod 行
     */
    public List<Map<String, Object>> entitiesByMod() {
        return entitiesByMod;
    }

    public List<Map<String, Object>> blockEntitiesByMod() { return blockEntitiesByMod; }
    public List<Map<String, Object>> blockEntityTypes() { return blockEntityTypes; }
    public int blockEntities() { return blockEntities; }

    /**
     * 返回总实体数。
     *
     * @return 实体数量
     */
    public int entities() {
        return entities;
    }

    /**
     * 返回总已加载区块数。
     *
     * @return 区块数量
     */
    public int loadedChunks() {
        return loadedChunks;
    }

    /**
     * 返回在线玩家数。
     *
     * @return 玩家数量
     */
    public int players() {
        return players;
    }

    /**
     * 清空维度历史和汇总数据。
     */
    public void clear() {
        histories.values().forEach(SampleHistory::clear);
        worlds = List.of();
        entitiesByMod = List.of();
        blockEntitiesByMod = List.of();
        blockEntityTypes = List.of();
        blockEntities = 0;
    }
}
