package com.github.tinggalleaf.blockbeat.web;

import com.github.tinggalleaf.blockbeat.Blockbeat;
import com.github.tinggalleaf.blockbeat.BlockbeatRuntime;
import com.github.tinggalleaf.blockbeat.Config;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class WebServer implements AutoCloseable {
    private static final Logger LOGGER = LoggerFactory.getLogger("Blockbeat/Web");
    private final BlockbeatRuntime runtime;
    private HttpServer server;
    private ExecutorService executor;

    public WebServer(BlockbeatRuntime runtime) { this.runtime = runtime; }

    public void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", Config.port()), 32);
        server.createContext("/", this::handle);
        executor = Executors.newFixedThreadPool(2, runnable -> {
            Thread thread = new Thread(runnable, "Blockbeat-Web");
            thread.setDaemon(true);
            return thread;
        });
        server.setExecutor(executor);
        server.start();
        LOGGER.info("Blockbeat 分析中心已启动：{}", url());
    }

    private void handle(HttpExchange exchange) throws IOException {
        try {
            if (!validHost(exchange)) { sendJson(exchange, 403, Map.of("error", "仅允许本机访问")); return; }
            String path = exchange.getRequestURI().getPath();
            switch (path) {
                case "/", "/index.html" -> sendResource(exchange, "index.html", "text/html; charset=utf-8");
                case "/api/health" -> sendJson(exchange, 200, Map.of("status", "ok", "enabled", Config.enabled(), "time", System.currentTimeMillis()));
                case "/api/snapshot", "/api/export" -> sendJson(exchange, 200, runtime.snapshot());
                case "/api/settings" -> updateSetting(exchange);
                case "/api/incidents" -> sendJson(exchange, 200, runtime.snapshot().get("incidents"));
                case "/api/help" -> sendJson(exchange, 200, help());
                case "/api/jfr/report" -> sendJson(exchange, 200, runtime.jfrReport());
                case "/api/sampler/start" -> startSampler(exchange);
                case "/api/sampler/stop" -> controlPost(exchange, () -> runtime.sampler().stop(), "采样已停止");
                case "/api/jfr/start" -> startJfr(exchange);
                case "/api/jfr/stop" -> stopJfr(exchange);
                case "/api/reset" -> controlPost(exchange, runtime::reset, "历史已清空");
                default -> {
                    if (path.startsWith("/assets/") && !path.contains("..")) sendResource(exchange, path.substring(1), contentType(path));
                    else sendJson(exchange, 404, Map.of("error", "接口不存在"));
                }
            }
        } catch (Exception exception) {
            LOGGER.warn("处理 Web 请求失败", exception);
            sendJson(exchange, 500, Map.of("error", exception.getMessage() == null ? "内部错误" : exception.getMessage()));
        } finally { exchange.close(); }
    }

    private Map<String, Object> help() {
        Map<String, Object> help = new LinkedHashMap<>();
        help.put("commands", List.of("/blockbeat 打开面板", "/blockbeat help 查看帮助", "/blockbeat monitor on|off 开关采集", "/blockbeat web on|off 开关面板", "/blockbeat set <配置项> <值> 修改所有运行参数", "/blockbeat sample <秒> 限时采样", "/blockbeat jfr 开始 JFR", "/blockbeat stop 停止采样/JFR", "/blockbeat reset 清空历史"));
        help.put("methodology", List.of("Tick 与帧间隔来自 Forge 事件精确计时", "Mod 与工作分类来自异步栈采样估算，不等于精确 CPU 时间", "卡顿事件保留触发时线程栈，适合定位瞬时根因", "JFR 用于 GC、分配、锁、文件与 Socket I/O 深度分析", "模型、粒子、光影、区块和光照按调用栈特征分类"));
        help.put("privacy", "仅绑定 127.0.0.1；数据保留在游戏进程内存和本地 JFR 文件，不上传。 ");
        return help;
    }

    private void updateSetting(HttpExchange exchange) throws IOException {
        if (!requirePost(exchange)) return;
        String key = query(exchange, "key", "");
        String value = query(exchange, "value", "");
        Map<String, Object> settings;
        if (List.of("enabled", "webEnabled", "autoSample").contains(key)) {
            boolean enabled = value.equals("true") || value.equals("on");
            if (key.equals("webEnabled")) Blockbeat.updateWebSetting(enabled);
            settings = runtime.updateSetting(key, enabled);
        } else if (List.of("slowTickMillis", "slowFrameMillis", "refreshMillis", "port", "historySize", "sampleIntervalMillis", "defaultSampleSeconds", "incidentLimit").contains(key)) {
            settings = runtime.updateSetting(key, Integer.parseInt(value));
        } else throw new IllegalArgumentException("不支持的配置项");
        sendJson(exchange, 200, settings);
    }

    private boolean validHost(HttpExchange exchange) {
        String host = exchange.getRequestHeaders().getFirst("Host");
        if (host == null) return true;
        String hostname = host.startsWith("[") ? host.substring(1, host.indexOf(']')) : host.split(":")[0];
        return hostname.equals("localhost") || hostname.equals("127.0.0.1") || hostname.equals("::1");
    }

    private void startSampler(HttpExchange exchange) throws IOException {
        if (!requirePost(exchange)) return;
        int seconds = queryInt(exchange, "seconds", Config.defaultSampleSeconds(), 5, 600);
        runtime.sampler().stop();
        boolean started = runtime.sampler().start(seconds);
        sendJson(exchange, started ? 200 : 409, Map.of("started", started, "message", started ? "采样已启动" : "游戏主线程尚未就绪"));
    }

    private void startJfr(HttpExchange exchange) throws IOException {
        if (!requirePost(exchange)) return;
        try {
            boolean started = runtime.jfr().start();
            sendJson(exchange, started ? 200 : 409, Map.of("started", started, "message", started ? "JFR 录制已启动" : "JFR 已在录制"));
        } catch (java.text.ParseException exception) { throw new IOException("JFR profile 配置不可用", exception); }
    }

    private void stopJfr(HttpExchange exchange) throws IOException {
        if (!requirePost(exchange)) return;
        Path file = runtime.jfr().stop();
        sendJson(exchange, 200, Map.of("message", file == null ? "没有活动录制" : "录制已保存", "file", file == null ? "" : file.toString()));
    }

    private void controlPost(HttpExchange exchange, Runnable action, String message) throws IOException {
        if (!requirePost(exchange)) return;
        action.run();
        sendJson(exchange, 200, Map.of("message", message));
    }

    private boolean requirePost(HttpExchange exchange) throws IOException {
        if ("POST".equals(exchange.getRequestMethod())) return true;
        sendJson(exchange, 405, Map.of("error", "该操作需要 POST"));
        return false;
    }

    private int queryInt(HttpExchange exchange, String name, int fallback, int minimum, int maximum) {
        try { return Math.max(minimum, Math.min(maximum, Integer.parseInt(query(exchange, name, String.valueOf(fallback))))); }
        catch (NumberFormatException ignored) { return fallback; }
    }

    private String query(HttpExchange exchange, String name, String fallback) {
        String query = exchange.getRequestURI().getRawQuery();
        if (query == null) return fallback;
        for (String pair : query.split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2 && parts[0].equals(name)) return URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
        }
        return fallback;
    }

    private String contentType(String path) {
        if (path.endsWith(".css")) return "text/css; charset=utf-8";
        if (path.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private void sendResource(HttpExchange exchange, String name, String contentType) throws IOException {
        try (InputStream input = WebServer.class.getResourceAsStream("/assets/blockbeat/web/" + name)) {
            if (input == null) { sendJson(exchange, 404, Map.of("error", "资源不存在")); return; }
            byte[] bytes = input.readAllBytes();
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.getResponseHeaders().set("Cache-Control", name.equals("index.html") ? "no-cache" : "public, max-age=3600");
            exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
            exchange.getResponseHeaders().set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; connect-src 'self'");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream output = exchange.getResponseBody()) { output.write(bytes); }
        }
    }

    private void sendJson(HttpExchange exchange, int status, Object body) throws IOException {
        byte[] bytes = JsonWriter.write(body).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream output = exchange.getResponseBody()) { output.write(bytes); }
    }

    public String url() { return "http://127.0.0.1:" + Config.port(); }
    @Override public void close() { if (server != null) { server.stop(0); server = null; } if (executor != null) { executor.shutdownNow(); executor = null; } }
}
