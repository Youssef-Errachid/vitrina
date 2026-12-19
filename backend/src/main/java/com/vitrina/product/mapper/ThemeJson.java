package com.vitrina.product.mapper;

import com.vitrina.product.dto.ThemeConfig;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

// ThemeConfig <-> JSON text for the theme_config column.
public final class ThemeJson {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private ThemeJson() {
    }

    public static String write(ThemeConfig theme) {
        return theme == null ? null : JSON.writeValueAsString(theme);
    }

    // Unreadable JSON is treated as "no theme" so a bad row can't break the product page.
    public static ThemeConfig read(String json) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return JSON.readValue(json, ThemeConfig.class);
        } catch (JacksonException e) {
            return null;
        }
    }
}
