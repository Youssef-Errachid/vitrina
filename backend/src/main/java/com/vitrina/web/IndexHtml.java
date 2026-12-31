package com.vitrina.web;

import com.vitrina.settings.SettingsResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.regex.Matcher;

// The React build's index.html (copied into static/ by `npm run build:backend`).
// Without a build (dev, tests) a minimal page is used, so tags can still be checked.
@Component
public class IndexHtml {

    private static final String FALLBACK = """
            <!doctype html>
            <html lang="en">
              <head>
                <meta charset="UTF-8" />
                <title>Vitrina</title>
              </head>
              <body><div id="root"></div></body>
            </html>
            """;

    private final String html;

    public IndexHtml() {
        this.html = load();
    }

    public String html() {
        return html;
    }

    // Puts the tags before </head>, replacing the default <title> when a new one is given.
    public String withHead(String title, String tags) {
        String page = html;
        if (title != null) {
            page = page.replaceFirst("(?s)<title>.*?</title>", Matcher.quoteReplacement("<title>" + title + "</title>"));
        }
        return page.replaceFirst("</head>", Matcher.quoteReplacement(tags + "</head>"));
    }

    // Inserts the public store settings as JSON before </head> in the given HTML,
    // so every React page (including the 404 page) can read them without a network
    // request. The JSON is escaped so a setting value can never close the script tag.
    public String withSettings(String html, SettingsResponse settings) {
        String json = settingsJson(settings);
        String script = """
                <script type="application/json" id="vitrina-settings">%s</script>
                """.formatted(json);
        return html.replaceFirst("</head>", Matcher.quoteReplacement(script + "</head>"));
    }

    private static String settingsJson(SettingsResponse s) {
        StringBuilder out = new StringBuilder("{");
        out.append("\"whatsappNumber\":").append(json(s.whatsappNumber())).append(",");
        out.append("\"metaPixelId\":").append(json(s.metaPixelId())).append(",");
        out.append("\"legalName\":").append(names(s.legalName())).append(",");
        out.append("\"legalAddress\":").append(names(s.legalAddress())).append(",");
        out.append("\"contactEmail\":").append(json(s.contactEmail())).append(",");
        out.append("\"retentionPeriod\":").append(names(s.retentionPeriod())).append(",");
        out.append("\"cndpNumber\":").append(json(s.cndpNumber())).append(",");
        out.append("\"heroEyebrow\":").append(names(s.heroEyebrow())).append(",");
        out.append("\"heroTitle\":").append(names(s.heroTitle())).append(",");
        out.append("\"heroDescription\":").append(names(s.heroDescription())).append(",");
        out.append("\"heroStat1Value\":").append(names(s.heroStat1Value())).append(",");
        out.append("\"heroStat1Label\":").append(names(s.heroStat1Label())).append(",");
        out.append("\"heroStat2Value\":").append(names(s.heroStat2Value())).append(",");
        out.append("\"heroStat2Label\":").append(names(s.heroStat2Label())).append(",");
        out.append("\"heroStat3Value\":").append(names(s.heroStat3Value())).append(",");
        out.append("\"heroStat3Label\":").append(names(s.heroStat3Label())).append(",");
        out.append("\"craftTitle\":").append(names(s.craftTitle())).append(",");
        out.append("\"craftBody\":").append(names(s.craftBody())).append(",");
        out.append("\"closingTitle\":").append(names(s.closingTitle())).append(",");
        out.append("\"closingBody\":").append(names(s.closingBody()));
        out.append("}");
        return out.toString();
    }

    private static String names(Map<String, String> map) {
        if (map == null) return "{}";
        StringBuilder out = new StringBuilder("{");
        boolean first = true;
        for (var e : map.entrySet()) {
            if (!first) out.append(",");
            first = false;
            out.append(json(e.getKey())).append(":").append(json(e.getValue()));
        }
        out.append("}");
        return out.toString();
    }

    private static String json(String value) {
        if (value == null) return "null";
        return '"' + escapeJson(value) + '"';
    }

    // Escapes a string for placement inside a JSON string literal.
    private static String escapeJson(String value) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\b' -> out.append("\\b");
                case '\f' -> out.append("\\f");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                // These characters are escaped as JSON unicode escapes (not HTML
                // entities): the script content is parsed as JSON verbatim, so
                // entities would be kept literally. \u003c etc. keep </script>,
                // tags and ampersands harmless while JSON.parse restores the text.
                case '<' -> out.append("\\u003c");
                case '>' -> out.append("\\u003e");
                case '&' -> out.append("\\u0026");
                case '\u2028', '\u2029' -> out.append("\\u").append(String.format("%04x", (int) c));
                default -> {
                    if (c < 0x20) {
                        out.append("\\u").append(String.format("%04x", (int) c));
                    } else {
                        out.append(c);
                    }
                }
            }
        }
        return out.toString();
    }


    private static String load() {
        ClassPathResource resource = new ClassPathResource("static/index.html");
        if (!resource.exists()) {
            return FALLBACK;
        }
        try (InputStream in = resource.getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return FALLBACK;
        }
    }
}
