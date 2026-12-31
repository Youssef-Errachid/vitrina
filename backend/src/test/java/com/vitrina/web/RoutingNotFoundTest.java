package com.vitrina.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Real HTTP server: unknown assets and files rely on the servlet error dispatch,
// which MockMvc does not run.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RoutingNotFoundTest {

    @Value("${local.server.port}")
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .POST(HttpRequest.BodyPublishers.noBody()).build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private static boolean containsIndex(HttpResponse<String> response) {
        return response.body() != null && response.body().contains("<div id=\"root\"></div>");
    }

    @Test
    void unknownBrowserPages_returnTheReactIndexWith404() throws Exception {
        for (String path : new String[]{"/abc", "/abc/def"}) {
            HttpResponse<String> response = get(path);
            assertEquals(404, response.statusCode(), path);
            assertTrue(response.headers().firstValue("Content-Type").orElse("").startsWith("text/html"), path);
            assertTrue(containsIndex(response), path);
        }
    }

    @Test
    void unknownApiPaths_areDeniedAndNeverHtml() throws Exception {
        for (String path : new String[]{"/api/unknown", "/api/admin/unknown"}) {
            HttpResponse<String> response = get(path);
            assertTrue(response.statusCode() == 401 || response.statusCode() == 403, path + " -> " + response.statusCode());
            assertFalse(response.headers().firstValue("Content-Type").orElse("").startsWith("text/html"), path);
            assertFalse(containsIndex(response), path);
        }
    }

    @Test
    void missingAssetsAndPhpPaths_arePlain404NotTheIndex() throws Exception {
        for (String path : new String[]{"/assets/missing.js", "/wp-login.php"}) {
            HttpResponse<String> response = get(path);
            assertEquals(404, response.statusCode(), path);
            assertFalse(containsIndex(response), path);
            for (String cache : response.headers().allValues("Cache-Control")) {
                assertFalse(cache.contains("max-age=31536000"), path + " cache: " + cache);
                assertFalse(cache.contains("immutable"), path + " cache: " + cache);
            }
        }
    }

    @Test
    void existingStaticFiles_areStillServed() throws Exception {
        HttpResponse<String> response = get("/assets/app-test.js");
        assertEquals(200, response.statusCode());
        assertTrue(response.body().contains("test asset"));
    }

    @Test
    void nonGetUnknownPaths_remainDenied() throws Exception {
        HttpResponse<String> response = post("/abc");
        assertTrue(response.statusCode() == 401 || response.statusCode() == 403,
                "status " + response.statusCode());
        assertFalse(containsIndex(response));
    }
}
