package com.vitrina.order.phone;

import java.util.Optional;
import java.util.regex.Pattern;

// One normalization rule for Moroccan 05/06/07 numbers (stored as +212XXXXXXXXX).
public final class MoroccanPhone {

    private static final Pattern LOCAL = Pattern.compile("0[5-7]\\d{8}");
    private static final Pattern NATIONAL = Pattern.compile("[5-7]\\d{8}");

    private MoroccanPhone() {
    }

    public static Optional<String> normalize(String raw) {
        if (raw == null) {
            return Optional.empty();
        }
        StringBuilder cleaned = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c >= '0' && c <= '9') {
                cleaned.append(c);
            } else if (c >= '\u0660' && c <= '\u0669') {
                cleaned.append((char) ('0' + (c - '\u0660')));
            } else if (c >= '\u06F0' && c <= '\u06F9') {
                cleaned.append((char) ('0' + (c - '\u06F0')));
            } else if (c == '+' || Character.isWhitespace(c) || c == '.' || c == '-' || c == '(' || c == ')') {
                cleaned.append(c);
            } else {
                return Optional.empty();
            }
        }
        String value = cleaned.toString().trim();
        boolean plus = value.startsWith("+");
        if (plus) {
            value = value.substring(1);
        }
        value = value.replaceAll("[\\s.\\-()]", "");
        if (!value.matches("\\d+")) {
            return Optional.empty();
        }
        if (plus) {
            if (!value.startsWith("212")) {
                return Optional.empty();
            }
            return fromCountryCode(value.substring(3));
        }
        if (value.startsWith("00")) {
            if (!value.startsWith("00212")) {
                return Optional.empty();
            }
            return fromCountryCode(value.substring(5));
        }
        if (value.startsWith("212")) {
            return fromCountryCode(value.substring(3));
        }
        if (LOCAL.matcher(value).matches()) {
            return Optional.of("+212" + value.substring(1));
        }
        return Optional.empty();
    }

    private static Optional<String> fromCountryCode(String national) {
        if (LOCAL.matcher(national).matches()) {
            return Optional.of("+212" + national.substring(1));
        }
        if (NATIONAL.matcher(national).matches()) {
            return Optional.of("+212" + national);
        }
        return Optional.empty();
    }

    // Search term for phone queries: formats like 06 12..., +212..., 00212... or partial digits
    // all reduce to digits that appear inside the stored +212XXXXXXXXX value.
    public static String searchTerm(String query) {
        if (query == null || query.isBlank()) {
            return "";
        }
        String trimmed = query.trim();
        StringBuilder digits = new StringBuilder();
        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (c >= '0' && c <= '9') {
                digits.append(c);
            } else if (c >= '\u0660' && c <= '\u0669') {
                digits.append((char) ('0' + (c - '\u0660')));
            } else if (c >= '\u06F0' && c <= '\u06F9') {
                digits.append((char) ('0' + (c - '\u06F0')));
            } else if (c == '+' || Character.isWhitespace(c) || c == '.' || c == '-' || c == '(' || c == ')') {
                continue;
            } else {
                return "";
            }
        }
        String value = digits.toString();
        if (value.isEmpty()) {
            return "";
        }
        if (value.startsWith("00")) {
            value = value.substring(2);
        }
        if (value.startsWith("2120")) {
            value = "212" + value.substring(4);
        } else if (value.startsWith("0") && value.length() > 1) {
            value = value.substring(1);
        }
        return value;
    }

    // Meta CAPI wants digits only (212...), without the leading "+".
    public static String toCapiDigits(String raw) {
        return normalize(raw)
                .map(value -> value.substring(1))
                .orElseGet(() -> raw == null ? "" : raw.replaceAll("[^0-9]", ""));
    }
}
