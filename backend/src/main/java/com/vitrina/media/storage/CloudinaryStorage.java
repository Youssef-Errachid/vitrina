package com.vitrina.media.storage;

import com.vitrina.media.entity.MediaKind;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Signed uploads through Cloudinary's REST API (no SDK needed).
@Component
public class CloudinaryStorage implements MediaStorage {

    static final String FOLDER = "vitrina/products/";
    private static final String API = "https://api.cloudinary.com/v1_1/{cloud}/{resourceType}/{action}";
    private static final Pattern PUBLIC_ID = Pattern.compile("(vitrina/products/\\d+/[0-9a-f-]{36})");

    private final RestClient http = RestClient.create();
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;

    public CloudinaryStorage(@Value("${app.cloudinary.cloud-name:}") String cloudName,
                             @Value("${app.cloudinary.api-key:}") String apiKey,
                             @Value("${app.cloudinary.api-secret:}") String apiSecret) {
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
    }

    @Override
    public String upload(byte[] content, String filename, String publicId, MediaKind kind) {
        MultiValueMap<String, Object> body = signedParams(Map.of("public_id", publicId));
        body.add("file", new ByteArrayResource(content) {
            @Override
            public String getFilename() {
                return filename == null ? "upload" : filename;
            }
        });
        Map<?, ?> result = call(kind, "upload", body);
        Object secureUrl = result == null ? null : result.get("secure_url");
        if (secureUrl == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Media storage returned no URL");
        }
        return deliveryUrl(secureUrl.toString());
    }

    @Override
    public void delete(String url, MediaKind kind) {
        call(kind, "destroy", signedParams(Map.of("public_id", publicIdOf(url))));
    }

    // q_auto,f_auto: Cloudinary picks the format and compression per device (cahier: "images are compressed").
    static String deliveryUrl(String secureUrl) {
        return secureUrl.replaceFirst("/upload/", "/upload/q_auto,f_auto/");
    }

    // The public id is the one we chose at upload, so it can be read back from the URL.
    static String publicIdOf(String url) {
        Matcher matcher = PUBLIC_ID.matcher(url);
        if (!matcher.find()) {
            throw new IllegalArgumentException("Not a Vitrina media URL: " + url);
        }
        return matcher.group(1);
    }

    // Cloudinary signature: SHA-1 of the sorted params "a=1&b=2" followed by the API secret.
    static String sign(Map<String, String> params, String secret) {
        StringBuilder toSign = new StringBuilder();
        new TreeMap<>(params).forEach((key, value) -> {
            if (!toSign.isEmpty()) {
                toSign.append('&');
            }
            toSign.append(key).append('=').append(value);
        });
        toSign.append(secret);
        try {
            byte[] hash = MessageDigest.getInstance("SHA-1").digest(toSign.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private MultiValueMap<String, Object> signedParams(Map<String, String> params) {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Media storage is not configured");
        }
        Map<String, String> toSign = new TreeMap<>(params);
        toSign.put("timestamp", String.valueOf(Instant.now().getEpochSecond()));
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        toSign.forEach(body::add);
        body.add("api_key", apiKey);
        body.add("signature", sign(toSign, apiSecret));
        return body;
    }

    private Map<?, ?> call(MediaKind kind, String action, MultiValueMap<String, Object> body) {
        String resourceType = kind == MediaKind.VIDEO ? "video" : "image";
        try {
            return http.post()
                    .uri(API, cloudName, resourceType, action)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(Map.class);
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().is4xxClientError()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File rejected by media storage");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Media storage error");
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Media storage unreachable");
        }
    }
}
