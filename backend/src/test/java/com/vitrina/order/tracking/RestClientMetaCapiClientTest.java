package com.vitrina.order.tracking;

import com.vitrina.settings.Settings;
import com.vitrina.settings.SettingsService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class RestClientMetaCapiClientTest {

    // Stub settings service: the stored pixel id is empty, so the fallback
    // pixel id passed to MetaCapiSettings is what gets used.
    private static final SettingsService STUB_SETTINGS = new SettingsService(null, null) {
        @Override
        public Settings getSettings() {
            Settings s = new Settings();
            s.setMetaPixelId("");
            return s;
        }
    };

    private static SettingsService settingsReturning(String storedPixelId) {
        return new SettingsService(null, null) {
            @Override
            public Settings getSettings() {
                Settings s = new Settings();
                s.setMetaPixelId(storedPixelId);
                return s;
            }
        };
    }

    private MetaCapiSettings settings(String pixel, String token, String version, String testCode) {
        return new MetaCapiSettings(STUB_SETTINGS, pixel, token, version, testCode);
    }

    private MetaPurchaseEvent event() {
        return new MetaPurchaseEvent(
                "Purchase",
                1_700_000_000L,
                "evt-123",
                "website",
                "https://shop.example/p/runner",
                "phone-hash",
                "city-hash",
                "203.0.113.9",
                "Test Browser",
                "fb.1.111.222",
                "fb.1.333.click",
                new BigDecimal("398.00"),
                "MAD",
                "42",
                "77");
    }

    @Test
    void buildBody_usesOfficialCapiParameterNames() {
        MetaCapiSettings settings = settings("pixel-1", "token-1", "v23.0", "TEST123");
        RestClientMetaCapiClient client = new RestClientMetaCapiClient(settings, RestClient.create());

        Map<String, Object> body = client.buildBody(event());

        assertEquals("TEST123", body.get("test_event_code"));
        List<?> data = (List<?>) body.get("data");
        assertEquals(1, data.size());
        Map<?, ?> payload = (Map<?, ?>) data.getFirst();
        assertEquals("Purchase", payload.get("event_name"));
        assertEquals(1_700_000_000L, payload.get("event_time"));
        assertEquals("evt-123", payload.get("event_id"));
        assertEquals("website", payload.get("action_source"));
        assertEquals("https://shop.example/p/runner", payload.get("event_source_url"));

        Map<?, ?> userData = (Map<?, ?>) payload.get("user_data");
        assertEquals(List.of("phone-hash"), userData.get("ph"));
        assertEquals(List.of("city-hash"), userData.get("ct"));
        // These fields must stay unhashed.
        assertEquals("203.0.113.9", userData.get("client_ip_address"));
        assertEquals("Test Browser", userData.get("client_user_agent"));
        assertEquals("fb.1.111.222", userData.get("fbp"));
        assertEquals("fb.1.333.click", userData.get("fbc"));

        Map<?, ?> customData = (Map<?, ?>) payload.get("custom_data");
        assertEquals(new BigDecimal("398.00"), customData.get("value"));
        assertEquals("MAD", customData.get("currency"));
        assertEquals(List.of("42"), customData.get("content_ids"));
        assertEquals("product", customData.get("content_type"));
        assertEquals("77", customData.get("order_id"));
    }

    @Test
    void sendPurchase_postsToGraphApiWithoutCallingMeta() {
        MetaCapiSettings settings = settings("pixel-1", "token-1", "v23.0", "");
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://graph.facebook.com/v23.0/pixel-1/events?access_token=token-1"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.data[0].event_id").value("evt-123"))
                .andExpect(jsonPath("$.data[0].event_name").value("Purchase"))
                .andRespond(withSuccess("{\"events_received\":1}", MediaType.APPLICATION_JSON));
        RestClientMetaCapiClient client = new RestClientMetaCapiClient(settings, builder.build());

        client.sendPurchase(event());

        server.verify();
    }

    @Test
    void storedPixelId_takesPrecedence_overEnvironmentFallback() {
        MetaCapiSettings settings = new MetaCapiSettings(
                settingsReturning("987654321"), "pixel-env", "token-1", "v23.0", "");
        assertEquals("987654321", settings.pixelId());
        assertTrue(settings.enabled());

        MetaCapiSettings emptySetting = new MetaCapiSettings(
                settingsReturning(""), "pixel-env", "token-1", "v23.0", "");
        assertEquals("pixel-env", emptySetting.pixelId());
    }

    @Test
    void emptyPixelOrToken_disablesClient() {
        assertFalse(settings("", "token", "v23.0", "").enabled());
        assertFalse(settings("pixel", "", "v23.0", "").enabled());
        assertTrue(settings("pixel", "token", "", "").enabled());
        assertEquals("v23.0", settings("pixel", "token", "", "").graphApiVersion());
    }
}
