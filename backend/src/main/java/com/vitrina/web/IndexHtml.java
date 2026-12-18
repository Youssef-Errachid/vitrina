package com.vitrina.web;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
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
