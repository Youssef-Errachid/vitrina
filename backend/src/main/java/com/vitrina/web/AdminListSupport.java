package com.vitrina.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

// Validation rules shared by all admin list endpoints.
public final class AdminListSupport {

    public static final int DEFAULT_SIZE = 20;
    public static final int MAX_SIZE = 100;
    public static final int MAX_IDS = 100;
    private static final Set<String> LANGS = Set.of("ar", "fr", "en");

    private AdminListSupport() {
    }

    public static int page(int page) {
        if (page < 0) {
            throw badRequest("page must be zero or greater");
        }
        return page;
    }

    public static int size(int size) {
        if (size < 1) {
            throw badRequest("size must be at least 1");
        }
        return Math.min(size, MAX_SIZE);
    }

    public static String dir(String dir, String defaultDir) {
        if (dir == null) {
            return defaultDir;
        }
        String value = dir.toLowerCase(Locale.ROOT);
        if (!value.equals("asc") && !value.equals("desc")) {
            throw badRequest("Unknown sort direction");
        }
        return value;
    }

    public static String lang(String lang) {
        if (lang == null) {
            return "fr";
        }
        if (!LANGS.contains(lang)) {
            throw badRequest("lang must be ar, fr or en");
        }
        return lang;
    }

    public static List<Long> ids(String ids) {
        if (ids == null) {
            return null;
        }
        String[] parts = ids.split(",", -1);
        if (parts.length > MAX_IDS) {
            throw badRequest("ids must contain at most " + MAX_IDS + " values");
        }
        List<Long> values = new ArrayList<>();
        for (String part : parts) {
            String text = part.trim();
            if (text.isEmpty()) {
                continue;
            }
            try {
                long id = Long.parseLong(text);
                if (id <= 0) {
                    throw badRequest("ids must contain positive numbers");
                }
                values.add(id);
            } catch (NumberFormatException e) {
                throw badRequest("ids must contain positive numbers");
            }
        }
        if (values.isEmpty() && !ids.isBlank()) {
            throw badRequest("ids must contain positive numbers");
        }
        return values;
    }

    public static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
