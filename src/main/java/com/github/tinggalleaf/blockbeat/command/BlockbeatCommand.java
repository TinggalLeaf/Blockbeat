package com.github.tinggalleaf.blockbeat.command;

import com.github.tinggalleaf.blockbeat.Blockbeat;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.ChatFormatting;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

import java.util.List;

public final class BlockbeatCommand {
    private BlockbeatCommand() {}

    @SubscribeEvent
    public static void register(RegisterCommandsEvent event) {
        event.getDispatcher().register(Commands.literal("blockbeat")
                .executes(context -> {
                    String url = Blockbeat.webUrl();
                    context.getSource().sendSuccess(() -> Component.literal("Blockbeat 分析中心：")
                            .append(Component.literal(url).withStyle(Style.EMPTY.withColor(ChatFormatting.GREEN).withClickEvent(new ClickEvent(ClickEvent.Action.OPEN_URL, url)))), false);
                    return 1;
                })
                .then(Commands.literal("help").executes(context -> {
                    String[] lines = {"§6Blockbeat 全能性能分析器", "§a/blockbeat §7打开本地面板", "§a/blockbeat monitor on|off §7开关采集", "§a/blockbeat web on|off §7开关 Web 服务", "§a/blockbeat sample <5-600> §7限时栈采样", "§a/blockbeat jfr §7开始 JVM 深度录制", "§a/blockbeat stop §7停止采样和 JFR", "§a/blockbeat reset §7清空历史与卡顿事件"};
                    for (String line : lines) context.getSource().sendSuccess(() -> Component.literal(line), false);
                    return 1;
                }))
                .then(Commands.literal("monitor").then(Commands.literal("on").executes(context -> setting(context, "enabled", true)))
                        .then(Commands.literal("off").executes(context -> setting(context, "enabled", false))))
                .then(Commands.literal("web").then(Commands.literal("on").executes(context -> setting(context, "webEnabled", true)))
                        .then(Commands.literal("off").executes(context -> setting(context, "webEnabled", false))))
                .then(Commands.literal("set").then(Commands.argument("key", StringArgumentType.word()).then(Commands.argument("value", StringArgumentType.word()).executes(context -> {
                    String key = StringArgumentType.getString(context, "key");
                    String value = StringArgumentType.getString(context, "value");
                    try {
                        if (List.of("enabled", "webEnabled", "autoSample").contains(key)) {
                            boolean enabled = value.equals("true") || value.equals("on");
                            if (key.equals("webEnabled")) Blockbeat.updateWebSetting(enabled);
                            Blockbeat.runtime().updateSetting(key, enabled);
                        } else {
                            Blockbeat.runtime().updateSetting(key, Integer.parseInt(value));
                        }
                        context.getSource().sendSuccess(() -> Component.literal("Blockbeat 配置已保存：" + key + " = " + value), true);
                        return 1;
                    } catch (Exception exception) {
                        context.getSource().sendFailure(Component.literal("配置失败：" + exception.getMessage()));
                        return 0;
                    }
                }))))
                .then(Commands.literal("sample").then(Commands.argument("seconds", IntegerArgumentType.integer(5, 600)).executes(context -> {
                    boolean started = Blockbeat.runtime().sampler().start(IntegerArgumentType.getInteger(context, "seconds"));
                    context.getSource().sendSuccess(() -> Component.literal(started ? "Blockbeat 栈采样已启动" : "采样已运行或主线程尚未就绪"), false);
                    return started ? 1 : 0;
                })))
                .then(Commands.literal("jfr").executes(context -> {
                    try {
                        boolean started = Blockbeat.runtime().jfr().start();
                        context.getSource().sendSuccess(() -> Component.literal(started ? "Blockbeat JFR 录制已启动" : "JFR 已在录制"), false);
                        return started ? 1 : 0;
                    } catch (Exception exception) {
                        context.getSource().sendFailure(Component.literal("JFR 启动失败：" + exception.getMessage()));
                        return 0;
                    }
                }))
                .then(Commands.literal("stop").executes(context -> {
                    Blockbeat.runtime().sampler().stop();
                    Blockbeat.runtime().jfr().stop();
                    context.getSource().sendSuccess(() -> Component.literal("Blockbeat 采样与 JFR 已停止"), false);
                    return 1;
                }))
                .then(Commands.literal("reset").executes(context -> {
                    Blockbeat.runtime().reset();
                    context.getSource().sendSuccess(() -> Component.literal("Blockbeat 历史已清空"), false);
                    return 1;
                })));
    }

    private static int setting(com.mojang.brigadier.context.CommandContext<net.minecraft.commands.CommandSourceStack> context, String key, boolean value) {
        try {
            if (key.equals("webEnabled")) Blockbeat.updateWebSetting(value);
            Blockbeat.runtime().updateSetting(key, value);
            context.getSource().sendSuccess(() -> Component.literal("Blockbeat 设置已保存：" + key + " = " + value), true);
            return 1;
        } catch (Exception exception) {
            context.getSource().sendFailure(Component.literal("设置失败：" + exception.getMessage()));
            return 0;
        }
    }
}
