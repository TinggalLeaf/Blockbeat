package com.github.tinggalleaf.blockbeat.collector;

import net.minecraftforge.event.level.ChunkEvent;
import net.minecraftforge.event.level.LevelEvent;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;
import net.minecraftforge.event.entity.EntityLeaveLevelEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

public final class WorldActivityCollector {
    private final ActivityCollector activity;
    public WorldActivityCollector(ActivityCollector activity) { this.activity = activity; }
    @SubscribeEvent public void onChunkLoad(ChunkEvent.Load event) { if (ConfigGate.enabled()) activity.increment("chunkLoads"); }
    @SubscribeEvent public void onChunkUnload(ChunkEvent.Unload event) { if (ConfigGate.enabled()) activity.increment("chunkUnloads"); }
    @SubscribeEvent public void onWorldLoad(LevelEvent.Load event) { if (ConfigGate.enabled()) activity.increment("worldLoads"); }
    @SubscribeEvent public void onWorldUnload(LevelEvent.Unload event) { if (ConfigGate.enabled()) activity.increment("worldUnloads"); }
    @SubscribeEvent public void onEntityJoin(EntityJoinLevelEvent event) { if (ConfigGate.enabled()) activity.increment("entityJoins"); }
    @SubscribeEvent public void onEntityLeave(EntityLeaveLevelEvent event) { if (ConfigGate.enabled()) activity.increment("entityLeaves"); }

    private static final class ConfigGate {
        private static boolean enabled() { return com.github.tinggalleaf.blockbeat.Config.enabled(); }
    }
}
