package com.vitrina.order.tracking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Minimal Meta Conversions API client (no SDK), with short timeouts.
@Component
public class RestClientMetaCapiClient implements MetaCapiClient {

    private static final Logger log = LoggerFactory.getLogger(RestClientMetaCapiClient.class);

    private final MetaCapiSettings settings;
    private final RestClient http;

    @Autowired
    public RestClientMetaCapiClient(MetaCapiSettings settings) {
        this(settings, buildClient());
    }

    // Visible for tests.
    RestClientMetaCapiClient(MetaCapiSettings settings, RestClient http) {
        this.settings = settings;
        this.http = http;
        log.info("Meta CAPI {}", settings.enabled() ? "enabled" : "disabled");
    }

    private static RestClient buildClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        return RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public void sendPurchase(MetaPurchaseEvent event) {
        if (!settings.enabled()) {
            return;
        }
        http.post()
                .uri(uriBuilder -> uriBuilder
                        .scheme("https")
                        .host("graph.facebook.com")
                        .path("/{version}/{pixelId}/events")
                        .queryParam("access_token", settings.accessToken())
                        .build(settings.graphApiVersion(), settings.pixelId()))
                .contentType(MediaType.APPLICATION_JSON)
                .body(buildBody(event))
                .retrieve()
                .toBodilessEntity();
    }

    // Official CAPI parameter names:
    // https://developers.facebook.com/docs/marketing-api/conversions-api/parameters
    Map<String, Object> buildBody(MetaPurchaseEvent event) {
        Map<String, Object> userData = new LinkedHashMap<>();
        userData.put("ph", List.of(event.phoneHash()));
        userData.put("ct", List.of(event.cityHash()));
        putIfPresent(userData, "client_ip_address", event.clientIpAddress());
        putIfPresent(userData, "client_user_agent", event.clientUserAgent());
        putIfPresent(userData, "fbp", event.fbp());
        putIfPresent(userData, "fbc", event.fbc());

        Map<String, Object> customData = new LinkedHashMap<>();
        customData.put("value", event.value());
        customData.put("currency", event.currency());
        customData.put("content_ids", List.of(event.contentId()));
        customData.put("content_type", "product");
        customData.put("order_id", event.orderId());

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("event_name", event.eventName());
        data.put("event_time", event.eventTime());
        data.put("event_id", event.eventId());
        data.put("action_source", event.actionSource());
        data.put("event_source_url", event.eventSourceUrl());
        data.put("user_data", userData);
        data.put("custom_data", customData);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("data", List.of(data));
        if (!settings.testEventCode().isEmpty()) {
            body.put("test_event_code", settings.testEventCode());
        }
        return body;
    }

    private static void putIfPresent(Map<String, Object> map, String key, String value) {
        if (value != null && !value.isBlank()) {
            map.put(key, value);
        }
    }
}
