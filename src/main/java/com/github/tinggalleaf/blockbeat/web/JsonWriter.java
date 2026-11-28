package com.github.tinggalleaf.blockbeat.web;

import java.lang.reflect.Array;
import java.lang.reflect.RecordComponent;
import java.util.Map;

/**
 * 面向快照 DTO 的零依赖 JSON 序列化器，支持 Map、集合、数组和 Java Record。
 */
public final class JsonWriter {
    private JsonWriter() {
    }

    /**
     * 将支持的 Java 对象转换为合法 JSON。
     *
     * @param value 任意快照值
     * @return JSON 文本
     */
    public static String write(Object value) {
        StringBuilder output = new StringBuilder(65536);
        append(output, value);
        return output.toString();
    }

    /**
     * 递归追加一个 JSON 值。
     *
     * @param output 输出缓冲
     * @param value 当前值
     */
    private static void append(StringBuilder output, Object value) {
        if (value == null) {
            output.append("null");
        } else if (value instanceof String || value instanceof Character) {
            appendString(output, value.toString());
        } else if (value instanceof Number || value instanceof Boolean) {
            if (value instanceof Double number && !Double.isFinite(number)) {
                output.append('0');
            } else {
                output.append(value);
            }
        } else if (value instanceof Map<?, ?> map) {
            appendMap(output, map);
        } else if (value instanceof Iterable<?> iterable) {
            appendIterable(output, iterable);
        } else if (value.getClass().isArray()) {
            appendArray(output, value);
        } else if (value.getClass().isRecord()) {
            appendRecord(output, value);
        } else {
            appendString(output, value.toString());
        }
    }

    /**
     * 序列化键值对象。
     *
     * @param output 输出缓冲
     * @param map 键值数据
     */
    private static void appendMap(StringBuilder output, Map<?, ?> map) {
        output.append('{');
        boolean first = true;
        for (Map.Entry<?, ?> entry : map.entrySet()) {
            if (!first) {
                output.append(',');
            }
            first = false;
            appendString(output, String.valueOf(entry.getKey()));
            output.append(':');
            append(output, entry.getValue());
        }
        output.append('}');
    }

    /**
     * 序列化可迭代集合。
     *
     * @param output 输出缓冲
     * @param iterable 集合
     */
    private static void appendIterable(StringBuilder output, Iterable<?> iterable) {
        output.append('[');
        boolean first = true;
        for (Object item : iterable) {
            if (!first) {
                output.append(',');
            }
            first = false;
            append(output, item);
        }
        output.append(']');
    }

    /**
     * 序列化任意基本类型或对象数组。
     *
     * @param output 输出缓冲
     * @param array 数组
     */
    private static void appendArray(StringBuilder output, Object array) {
        output.append('[');
        for (int i = 0; i < Array.getLength(array); i++) {
            if (i > 0) {
                output.append(',');
            }
            append(output, Array.get(array, i));
        }
        output.append(']');
    }

    /**
     * 通过 Record 访问器序列化命名字段。
     *
     * @param output 输出缓冲
     * @param value Record 实例
     */
    private static void appendRecord(StringBuilder output, Object value) {
        output.append('{');
        RecordComponent[] components = value.getClass().getRecordComponents();
        try {
            for (int i = 0; i < components.length; i++) {
                if (i > 0) {
                    output.append(',');
                }
                appendString(output, components[i].getName());
                output.append(':');
                append(output, components[i].getAccessor().invoke(value));
            }
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException("无法序列化性能快照", exception);
        }
        output.append('}');
    }

    /**
     * 写入带引号的字符串并转义控制字符。
     *
     * @param output 输出缓冲
     * @param value 原始字符串
     */
    private static void appendString(StringBuilder output, String value) {
        output.append('"');
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            switch (character) {
                case '"' -> output.append("\\\"");
                case '\\' -> output.append("\\\\");
                case '\b' -> output.append("\\b");
                case '\f' -> output.append("\\f");
                case '\n' -> output.append("\\n");
                case '\r' -> output.append("\\r");
                case '\t' -> output.append("\\t");
                default -> {
                    if (character < 0x20) {
                        output.append(String.format("\\u%04x", (int) character));
                    } else {
                        output.append(character);
                    }
                }
            }
        }
        output.append('"');
    }
}
