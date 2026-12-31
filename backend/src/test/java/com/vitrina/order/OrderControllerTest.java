package com.vitrina.order;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.notification.TelegramNotifier;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.service.OrderRateLimiter;
import com.vitrina.order.service.PhoneOrderRateLimiter;
import com.vitrina.order.tracking.MetaCapiClient;
import com.vitrina.order.tracking.MetaCapiSettings;
import com.vitrina.order.tracking.MetaPurchaseEvent;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OrderControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired OrderRepository orders;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    // No Redis in tests.
    @MockitoBean OrderRateLimiter rateLimiter;
    @MockitoBean PhoneOrderRateLimiter phoneRateLimiter;
    // No real Meta API calls in tests.
    @MockitoBean MetaCapiClient metaCapiClient;
    @MockitoBean MetaCapiSettings metaCapiSettings;
    @MockitoBean TelegramNotifier telegramNotifier;

    private Long publishedId;
    private Long draftId;

    @BeforeEach
    void setUp() {
        clean();
        Mockito.reset(metaCapiClient, metaCapiSettings, telegramNotifier);
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        publishedId = products.save(product(category, "runner", ProductStatus.PUBLISHED)).getId();
        draftId = products.save(product(category, "hidden", ProductStatus.DRAFT)).getId();
        given(rateLimiter.tryAcquire(anyString())).willReturn(true);
        given(phoneRateLimiter.tryAcquire(anyString())).willReturn(true);
    }

    // Orders reference products, products reference categories: delete in that order.
    @AfterEach
    void clean() {
        orders.deleteAll();
        products.deleteAll();
        categories.deleteAll();
    }

    private Product product(Category category, String slug, ProductStatus status) {
        return new Product(category, templates.findAllByOrderByIdAsc().getFirst(), slug,
                new BigDecimal("199.00"), null, status,
                Map.of("ar", new ProductTranslation("حذاء", null),
                        "fr", new ProductTranslation("Basket", null),
                        "en", new ProductTranslation("Runner", null)));
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    private String body(Long productId, int quantity, String phone) {
        return body(productId, quantity, phone, null);
    }

    private String body(Long productId, int quantity, String phone, String extraJson) {
        // unitPrice is sent on purpose: the server must ignore it and use the product price.
        String extra = extraJson == null || extraJson.isBlank() ? "" : ", " + extraJson;
        return """
                {"productId": %d, "quantity": %d, "unitPrice": 1,
                 "customerName": "  Sara  ", "phone": "%s", "city": "Rabat", "address": "12 rue Example"%s}
                """.formatted(productId, quantity, phone, extra);
    }

    private static String sha256(String value) throws Exception {
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(hash);
    }

    private void assertNoCapiCalls() throws InterruptedException {
        Thread.sleep(300);
        verifyNoInteractions(metaCapiClient);
    }

    private Long placeOrder() throws Exception {
        String response = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(publishedId, 1, "0612345678")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    @Test
    void create_withoutToken_usesServerPrice_returns201() throws Exception {
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(publishedId, 2, "+212 6 12-34-56-78")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.customerName").value("Sara"))
                .andExpect(jsonPath("$.phone").value("+212612345678"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].unitPrice").value(199.0))
                .andExpect(jsonPath("$.items[0].productNames.en").value("Runner"))
                .andExpect(jsonPath("$.total").value(398.0))
                .andExpect(jsonPath("$.attribution").doesNotExist());
    }

    @Test
    void attribution_isSavedVisibleToAdminAndAbsentFromPublicResponse() throws Exception {
        String attribution = """
                "attribution": {
                  "utmSource": "facebook", "utmMedium": "cpc", "utmCampaign": "spring",
                  "utmContent": "ad-1", "utmTerm": "shoes", "fbclid": "click-123"
                }
                """;
        String response = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", attribution)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.attribution").doesNotExist())
                .andExpect(jsonPath("$.utmSource").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.id")).longValue();

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attribution.utmSource").value("facebook"))
                .andExpect(jsonPath("$.attribution.utmMedium").value("cpc"))
                .andExpect(jsonPath("$.attribution.utmCampaign").value("spring"))
                .andExpect(jsonPath("$.attribution.utmContent").value("ad-1"))
                .andExpect(jsonPath("$.attribution.utmTerm").value("shoes"))
                .andExpect(jsonPath("$.attribution.fbclid").value("click-123"));
    }

    @Test
    void tooLongAttribution_isTruncatedOrDroppedAndOrderAccepted() throws Exception {
        String attribution = """
                "attribution": {"utmSource": "%s", "utmContent": "%s", "fbclid": "%s"}
                """.formatted("s".repeat(300), "c".repeat(300), "f".repeat(501));
        String response = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", attribution)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.id")).longValue();

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attribution.utmSource").value("s".repeat(255)))
                .andExpect(jsonPath("$.attribution.utmContent").value("c".repeat(255)))
                .andExpect(jsonPath("$.attribution.fbclid").doesNotExist())
                .andExpect(jsonPath("$.attribution.utmMedium").doesNotExist());
    }

    @Test
    void maximumLengthClickIdentifiers_areKept() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String fbclid = "f".repeat(500);
        String fbc = "c".repeat(1000);
        String fbp = "p".repeat(255);
        String tracking = """
                "attribution": {"fbclid": "%s"},
                "eventId": "evt-max", "consent": true, "fbc": "%s", "fbp": "%s"
                """.formatted(fbclid, fbc, fbp);
        String response = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.id")).longValue();

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attribution.fbclid").value(fbclid));

        ArgumentCaptor<MetaPurchaseEvent> captor = ArgumentCaptor.forClass(MetaPurchaseEvent.class);
        verify(metaCapiClient, timeout(3000)).sendPurchase(captor.capture());
        assertEquals(fbc, captor.getValue().fbc());
        assertEquals(fbp, captor.getValue().fbp());
    }

    @Test
    void oversizedFbcFbpAndFbclid_areDroppedAndOrderAccepted() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String tracking = """
                "attribution": {"fbclid": "%s"},
                "eventId": "evt-too-long", "consent": true, "fbc": "%s", "fbp": "%s"
                """.formatted("f".repeat(501), "c".repeat(1001), "p".repeat(256));
        String response = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.id")).longValue();

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attribution.fbclid").doesNotExist());

        ArgumentCaptor<MetaPurchaseEvent> captor = ArgumentCaptor.forClass(MetaPurchaseEvent.class);
        verify(metaCapiClient, timeout(3000)).sendPurchase(captor.capture());
        assertNull(captor.getValue().fbc());
        assertNull(captor.getValue().fbp());
    }

    @Test
    void withoutConsent_sendsNothingEvenWhenMetaIsConfigured() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String tracking = "\"eventId\": \"evt-no-consent\", \"consent\": false, \"fbclid\": \"click-1\"";
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated());
        assertNoCapiCalls();
    }

    @Test
    void withConsentButNoToken_sendsNothing() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(false);
        String tracking = "\"eventId\": \"evt-no-token\", \"consent\": true, \"fbclid\": \"click-1\"";
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated());
        assertNoCapiCalls();
    }

    @Test
    void withConsent_sendsPurchaseWithSameEventIdHashedCustomerAndServerTotal() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String tracking = """
                "attribution": {"fbclid": "click-abc"},
                "eventId": "evt-123", "consent": true, "fbp": "fb.1.111.222",
                "pageUrl": "http://localhost/p/runner?utm_source=fb"
                """;
        String response = mockMvc.perform(post("/api/public/orders")
                        .with(req -> {
                            req.setRemoteAddr("203.0.113.9");
                            return req;
                        })
                        .header("User-Agent", "JUnit Browser")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 2, "06 12 34 56 78", tracking)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(response, "$.id")).longValue();

        ArgumentCaptor<MetaPurchaseEvent> captor = ArgumentCaptor.forClass(MetaPurchaseEvent.class);
        verify(metaCapiClient, timeout(3000)).sendPurchase(captor.capture());
        MetaPurchaseEvent event = captor.getValue();

        assertEquals("Purchase", event.eventName());
        assertEquals("evt-123", event.eventId());
        assertEquals("website", event.actionSource());
        assertEquals("http://localhost/p/runner?utm_source=fb", event.eventSourceUrl());
        assertEquals(sha256("212612345678"), event.phoneHash());
        assertEquals(sha256("rabat"), event.cityHash());
        assertEquals("203.0.113.9", event.clientIpAddress());
        assertEquals("JUnit Browser", event.clientUserAgent());
        assertEquals("fb.1.111.222", event.fbp());
        assertNotNull(event.fbc());
        assertTrue(event.fbc().startsWith("fb.1."));
        assertTrue(event.fbc().endsWith(".click-abc"));
        assertEquals(0, new BigDecimal("398.00").compareTo(event.value()));
        assertEquals("MAD", event.currency());
        assertEquals(String.valueOf(publishedId), event.contentId());
        assertEquals(String.valueOf(id), event.orderId());
        assertTrue(event.eventTime() > 1_600_000_000L);
        assertFalse(event.phoneHash().equalsIgnoreCase("0612345678"));
    }

    @Test
    void mismatchedPageUrlHost_fallsBackToProductSlugUrl() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String tracking = """
                "eventId": "evt-url", "consent": true,
                "pageUrl": "https://evil.example/not-our-host"
                """;
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated());

        ArgumentCaptor<MetaPurchaseEvent> captor = ArgumentCaptor.forClass(MetaPurchaseEvent.class);
        verify(metaCapiClient, timeout(3000)).sendPurchase(captor.capture());
        assertEquals("http://localhost/p/runner", captor.getValue().eventSourceUrl());
        assertNull(captor.getValue().fbc());
    }

    @Test
    void metaFailure_stillReturns201() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        willThrow(new RestClientException("timeout")).given(metaCapiClient).sendPurchase(any());
        String tracking = "\"eventId\": \"evt-error\", \"consent\": true";
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isCreated());
        verify(metaCapiClient, timeout(3000)).sendPurchase(any());
    }

    @Test
    void rejectedOrders_sendNothing() throws Exception {
        given(metaCapiSettings.enabled()).willReturn(true);
        String tracking = "\"eventId\": \"evt-rejected\", \"consent\": true, \"fbclid\": \"click-1\"";

        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "call me", tracking)))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(draftId, 1, "0612345678", tracking)))
                .andExpect(status().isNotFound());
        given(rateLimiter.tryAcquire(anyString())).willReturn(false);
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(publishedId, 1, "0612345678", tracking)))
                .andExpect(status().isTooManyRequests());

        assertNoCapiCalls();
    }

    @Test
    void create_draftProduct_returns404() throws Exception {
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(draftId, 1, "0612345678")))
                .andExpect(status().isNotFound());
    }

    @Test
    void create_invalidPhone_returns400() throws Exception {
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(publishedId, 1, "call me")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_zeroQuantity_returns400() throws Exception {
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(publishedId, 0, "0612345678")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_overRateLimit_returns429() throws Exception {
        given(rateLimiter.tryAcquire(anyString())).willReturn(false);
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(body(publishedId, 1, "0612345678")))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void adminList_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/orders"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminList_filtersByStatus() throws Exception {
        Long confirmed = placeOrder();
        placeOrder();
        mockMvc.perform(patch("/api/admin/orders/{id}/status", confirmed).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"CONFIRMED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/orders").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.totalItems").value(2));
        mockMvc.perform(get("/api/admin/orders").param("status", "NEW").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].status").value("NEW"));
    }

    @Test
    void changeStatus_allowedMove_returns200() throws Exception {
        Long id = placeOrder();
        mockMvc.perform(patch("/api/admin/orders/{id}/status", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"CONFIRMED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    void changeStatus_skippedStep_returns409() throws Exception {
        Long id = placeOrder();
        mockMvc.perform(patch("/api/admin/orders/{id}/status", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"DELIVERED\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void deleteProduct_withOrders_returns409() throws Exception {
        placeOrder();
        mockMvc.perform(delete("/api/admin/products/{id}", publishedId).with(admin()))
                .andExpect(status().isConflict());
    }
}
