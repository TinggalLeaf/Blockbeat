package com.github.tinggalleaf.blockbeat;

import com.github.tinggalleaf.blockbeat.command.BlockbeatCommand;
import com.github.tinggalleaf.blockbeat.web.WebServer;
import com.mojang.logging.LogUtils;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.server.ServerStoppedEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.ModLoadingContext;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.config.ModConfig;
import net.minecraftforge.fml.event.lifecycle.FMLCommonSetupEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import org.slf4j.Logger;

import java.io.IOException;

/**
 * Blockbeat 入口，仅负责装配配置、运行时、命令和 Web 服务。
 */
@Mod(Blockbeat.MODID)
public final class Blockbeat {
    /**
     * Mod 元数据和网络资源共用的唯一标识。
     */
    public static final String MODID = "blockbeat";
    private static final Logger LOGGER = LogUtils.getLogger();
    private static BlockbeatRuntime runtime;
    private static WebServer webServer;

    /**
     * 注册 Forge 配置、生命周期监听与命令监听。
     */
    public Blockbeat() {
        ModLoadingContext.get().registerConfig(ModConfig.Type.COMMON, Config.SPEC);
        FMLJavaModLoadingContext.get().getModEventBus().addListener(this::commonSetup);
        MinecraftForge.EVENT_BUS.register(this);
        MinecraftForge.EVENT_BUS.register(BlockbeatCommand.class);
    }

    /**
     * 在通用初始化阶段创建采集器并启动回环 Web 服务。
     *
     * @param event Forge 通用初始化事件
     */
    private void commonSetup(FMLCommonSetupEvent event) {
        event.enqueueWork(() -> {
            runtime = new BlockbeatRuntime();
            if (Config.webEnabled()) {
                webServer = new WebServer(runtime);
                try {
                    webServer.start();
                } catch (IOException exception) {
                    LOGGER.error("Blockbeat Web 服务启动失败，游戏内采集仍可继续", exception);
                }
            }
            Runtime.getRuntime().addShutdownHook(new Thread(Blockbeat::shutdown, "Blockbeat-Shutdown"));
        });
    }

    /**
     * 在服务端 Tick 末尾更新采样目标和每秒世界统计。
     *
     * @param event Forge 服务端 Tick 事件
     */
    @SubscribeEvent
    public void onServerTick(TickEvent.ServerTickEvent event) {
        if (event.phase == TickEvent.Phase.END && runtime != null) {
            runtime.onServerTick(event.getServer());
        }
    }

    @SubscribeEvent
    public void onClientTick(TickEvent.ClientTickEvent event) {
        if (event.phase == TickEvent.Phase.START && runtime != null) {
            runtime.onClientTick();
        }
    }

    public static synchronized void updateWebSetting(boolean enabled) {
        if (enabled && webServer == null && runtime != null) {
            webServer = new WebServer(runtime);
            try {
                webServer.start();
            } catch (IOException exception) {
                webServer = null;
                throw new IllegalStateException("Web 服务启动失败：" + exception.getMessage(), exception);
            }
        } else if (!enabled && webServer != null) {
            webServer.close();
            webServer = null;
        }
    }

    /**
     * 在世界完全关闭后清除旧服务端引用。
     *
     * @param event 服务端停止事件
     */
    @SubscribeEvent
    public void onServerStopped(ServerStoppedEvent event) {
        if (runtime != null) {
            runtime.clearServer();
        }
    }

    /**
     * 返回当前组合运行时。
     *
     * @return 已初始化运行时
     */
    public static BlockbeatRuntime runtime() {
        return runtime;
    }

    /**
     * 返回可分享的本地面板地址。
     *
     * @return 回环 HTTP 地址
     */
    public static String webUrl() {
        return webServer == null ? "http://127.0.0.1:" + Config.port() : webServer.url();
    }

    /**
     * 幂等释放 Web、采样和 JFR 资源。
     */
    private static synchronized void shutdown() {
        if (webServer != null) {
            webServer.close();
            webServer = null;
        }
        if (runtime != null) {
            runtime.close();
            runtime = null;
        }
    }
}
