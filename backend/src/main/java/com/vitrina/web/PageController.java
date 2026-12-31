package com.vitrina.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

// Serves the React app. /p/{slug} also gets Open Graph tags, because link
// previews (WhatsApp, Facebook) read the HTML and do not run JavaScript.
@Controller
public class PageController {

    private final IndexHtml index;
    private final ShareTagsService shareTags;

    public PageController(IndexHtml index, ShareTagsService shareTags) {
        this.index = index;
        this.shareTags = shareTags;
    }

    @GetMapping("/p/{slug}")
    public ResponseEntity<String> product(@PathVariable String slug,
                                          @RequestParam(required = false) String lang,
                                          HttpServletRequest request) {
        String pageUrl = request.getRequestURL().toString() + (lang == null ? "" : "?lang=" + lang);
        return shareTags.forProduct(slug, lang, pageUrl)
                .map(tags -> page(HttpStatus.OK, index.withHead(tags.title(), tags.headTags())))
                .orElseGet(() -> page(HttpStatus.NOT_FOUND, index.html())); // React shows "not available"
    }

    // Client-side routes: reloading or opening a link must return the React app.
    @GetMapping({"/", "/privacy", "/admin", "/admin/**"})
    public ResponseEntity<String> app() {
        return page(HttpStatus.OK, index.html());
    }

    // Unknown browser pages show the React 404 page. Paths starting with api/,
    // assets/ or fonts/ are left to security/static handlers, and file-like
    // paths (containing a dot in the last segment) stay plain 404s.
    @GetMapping({"/{path:^(?!api$|assets$|fonts$|error$)[^.]*}",
            "/{path:^(?!api$|assets$|fonts$|error$)[^.]*}/**"})
    public ResponseEntity<String> notFound(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String lastSegment = uri.substring(uri.lastIndexOf('/') + 1);
        if (lastSegment.contains(".")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return page(HttpStatus.NOT_FOUND, index.html());
    }

    private static ResponseEntity<String> page(HttpStatus status, String html) {
        return ResponseEntity.status(status)
                .contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .cacheControl(CacheControl.noCache()) // always pick up a new build
                .body(html);
    }
}
