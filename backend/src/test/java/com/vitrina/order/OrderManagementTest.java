package com.vitrina.order;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.notification.OrderNotificationEvent;
import com.vitrina.order.notification.TelegramNotifier;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.service.OrderClientInfo;
import com.vitrina.order.service.OrderRateLimiter;
import com.vitrina.order.service.OrderService;
import com.vitrina.order.service.PhoneOrderRateLimiter;
import com.vitrina.order.tracking.MetaCapiClient;
import com.vitrina.order.tracking.MetaCapiSettings;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OrderManagementTest {

    @Autowired MockMvc mockMvc;
    @Autowired OrderRepository orders;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;
    @Autowired JdbcTemplate jdbc;
    @Autowired OrderService orderService;
    @Autowired PlatformTransactionManager transactionManager;

    @MockitoBean OrderRateLimiter rateLimiter;
    @MockitoBean PhoneOrderRateLimiter phoneRateLimiter;
    @MockitoBean MetaCapiClient metaCapiClient;
    @MockitoBean MetaCapiSettings metaCapiSettings;
    @MockitoBean TelegramNotifier telegramNotifier;

    private final JsonMapper json = JsonMapper.builder().build();
    private Long productOneId;
    private Long productTwoId;
    private Long hiddenProductId;

    @BeforeEach
    void setUp() {
        clean();
        Mockito.reset(metaCapiClient, metaCapiSettings, telegramNotifier);
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        productOneId = products.save(product(category, "runner", ProductStatus.PUBLISHED)).getId();
        productTwoId = products.save(product(category, "sandal", ProductStatus.PUBLISHED)).getId();
        hiddenProductId = products.save(product(category, "hidden", ProductStatus.DRAFT)).getId();
        given(rateLimiter.tryAcquire(anyString())).willReturn(true);
        given(phoneRateLimiter.tryAcquire(anyString())).willReturn(true);
    }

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

    private Map<String, Object> fields(Long productId, String name, String phone) {
        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("productId", productId);
        fields.put("quantity", 1);
        fields.put("customerName", name);
        fields.put("phone", phone);
        fields.put("city", "Rabat");
        fields.put("address", "12 rue Example");
        return fields;
    }

    private String json(Map<String, Object> fields) {
        return this.json.writeValueAsString(fields);
    }

    private Long create(Map<String, Object> fields) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(json(fields)))
                .andExpect(status().isCreated())
                .andReturn();
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    private Long createOrder(Long productId, String name, String phone, String extraJson) throws Exception {
        Map<String, Object> fields = fields(productId, name, phone);
        if (extraJson != null && !extraJson.isBlank()) {
            @SuppressWarnings("unchecked")
            Map<String, Object> extra = json.readValue(extraJson, Map.class);
            fields.putAll(extra);
        }
        return create(fields);
    }

    private void changeStatus(Long id, String status) throws Exception {
        mockMvc.perform(patch("/api/admin/orders/{id}/status", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"" + status + "\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void createWithoutAddress_storesNull_andAcceptsValidLanguageOnly() throws Exception {
        Map<String, Object> fields = fields(productOneId, "Sara", "06 12 34 56 78");
        fields.remove("address");
        fields.put("lang", "ar");
        MvcResult result = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(json(fields)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.address").doesNotExist())
                .andExpect(jsonPath("$.lang").doesNotExist())
                .andExpect(jsonPath("$.note").doesNotExist())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist())
                .andExpect(jsonPath("$.attribution").doesNotExist())
                .andReturn();
        long id = ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
        assertNull(orders.findById(id).orElseThrow().getAddress());
        assertEquals("ar", orders.findById(id).orElseThrow().getLang());

        Map<String, Object> withLanguage = fields(productOneId, "Sara 2", "0612345679");
        withLanguage.remove("address");
        withLanguage.put("lang", "de");
        Long secondId = create(withLanguage);
        assertNull(orders.findById(secondId).orElseThrow().getLang());

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lang").value("ar"))
                .andExpect(jsonPath("$.address").doesNotExist());
    }

    @Test
    void duplicate_detectedWithin24hForSamePhoneAndProduct_butNotOtherProductOrCancelledOrOld() throws Exception {
        Long first = createOrder(productOneId, "Sara", "0612345678", null);
        // Different formatting of the same number still matches.
        Long second = create(fields(productOneId, "Sara", "+212 6 12 34 56 78"));
        mockMvc.perform(get("/api/admin/orders/{id}", second).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateOfOrderId").value(first));

        // The public response never exposes the duplicate flag.
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(fields(productOneId, "Sara 3", "0612345678"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist());

        // Another product does not count as a duplicate.
        Long otherProduct = create(fields(productTwoId, "Sara", "0612345678"));
        mockMvc.perform(get("/api/admin/orders/{id}", otherProduct).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist());

        // A cancelled earlier order is ignored.
        Long cancelled = createOrder(productOneId, "Cancelled", "0700000001", null);
        changeStatus(cancelled, "CANCELLED");
        Long afterCancelled = create(fields(productOneId, "After", "0700000001"));
        mockMvc.perform(get("/api/admin/orders/{id}", afterCancelled).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist());

        // An order older than 24 hours is ignored.
        Long old = createOrder(productOneId, "Old", "0700000002", null);
        jdbc.update("update customer_order set created_at = ? where id = ?",
                LocalDateTime.now(ZoneOffset.UTC).minusHours(25), old);
        Long recent = create(fields(productOneId, "Recent", "0700000002"));
        mockMvc.perform(get("/api/admin/orders/{id}", recent).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist());

        // Never rejects or merges: both duplicate orders and the public duplicate-check order are kept.
        assertEquals(8, orders.count());
    }

    @Test
    void noAnswer_transitionsFollowTheStatusRules() throws Exception {
        Long first = createOrder(productOneId, "Sara", "0600000001", null);
        changeStatus(first, "NO_ANSWER");
        changeStatus(first, "CONFIRMED");
        mockMvc.perform(get("/api/admin/orders/{id}", first).with(admin()))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        Long second = createOrder(productOneId, "Sara", "0600000002", null);
        changeStatus(second, "NO_ANSWER");
        changeStatus(second, "CANCELLED");
        mockMvc.perform(get("/api/admin/orders/{id}", second).with(admin()))
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        Long third = createOrder(productOneId, "Sara", "0600000003", null);
        changeStatus(third, "NO_ANSWER");
        mockMvc.perform(patch("/api/admin/orders/{id}/status", third).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"SHIPPED\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void partialEdit_updatesOnlyGivenFields_clearsEmptyAddressAndNote_andValidates() throws Exception {
        Map<String, Object> initial = fields(productOneId, "Sara", "0612345678");
        initial.put("lang", "fr");
        Long id = create(initial);

        // Only city changes.
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"city\": \"Casablanca\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("Casablanca"))
                .andExpect(jsonPath("$.customerName").value("Sara"))
                .andExpect(jsonPath("$.phone").value("+212612345678"))
                .andExpect(jsonPath("$.address").value("12 rue Example"))
                .andExpect(jsonPath("$.lang").value("fr"))
                .andExpect(jsonPath("$.items[0].productId").value(productOneId))
                .andExpect(jsonPath("$.items[0].quantity").value(1))
                .andExpect(jsonPath("$.status").value("NEW"));

        // Empty address clears it; note is trimmed and admin-only.
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"address\": \"   \", \"note\": \"  follow up  \", \"phone\": \"06 99 88 77 66\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.address").doesNotExist())
                .andExpect(jsonPath("$.note").value("follow up"))
                .andExpect(jsonPath("$.phone").value("+212699887766"));

        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\": \"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.note").doesNotExist());

        // Immutable fields in the body are ignored.
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\": 999, \"quantity\": 99, \"price\": 1, \"status\": \"DELIVERED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.items[0].productId").value(productOneId))
                .andExpect(jsonPath("$.items[0].quantity").value(1))
                .andExpect(jsonPath("$.items[0].unitPrice").value(199.0));

        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"phone\": \"123\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"customerName\": \"   \"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"city\": \"\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\": \"" + "n".repeat(1001) + "\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/admin/orders/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"city\": \"Rabat\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void search_byNamePhoneId_isCaseInsensitiveAndTreatsWildcardsLiterally() throws Exception {
        Long sara = createOrder(productOneId, "Sara", "0611111111", null);
        Long wool = createOrder(productOneId, "100% Wool", "0622222222", null);
        Long under = createOrder(productOneId, "A_B Store", "0633333333", null);
        Long other = createOrder(productOneId, "Other", "0644444444", null);

        mockMvc.perform(get("/api/admin/orders").param("q", "sArA").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(sara));

        mockMvc.perform(get("/api/admin/orders").param("q", "06 33 33 33 33").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(under));

        mockMvc.perform(get("/api/admin/orders").param("q", "+212 6 44 44 44 44").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(other));

        mockMvc.perform(get("/api/admin/orders").param("q", "64444").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(other));

        mockMvc.perform(get("/api/admin/orders").param("q", "#" + wool).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(wool));

        mockMvc.perform(get("/api/admin/orders").param("q", String.valueOf(under)).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(under));

        // % and _ are literal characters, not wildcards.
        mockMvc.perform(get("/api/admin/orders").param("q", "%").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(wool));
        mockMvc.perform(get("/api/admin/orders").param("q", "_").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(under));

        changeStatus(sara, "CONFIRMED");
        mockMvc.perform(get("/api/admin/orders").param("q", "sara").param("status", "NEW").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void pagination_returnsMetadataNewestFirstStable_withSizeLimit() throws Exception {
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            ids.add(createOrder(productOneId, "Customer " + i, "061000000" + i, null));
        }
        mockMvc.perform(get("/api/admin/orders").param("page", "0").param("size", "2").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].id").value(ids.get(4)))
                .andExpect(jsonPath("$.items[1].id").value(ids.get(3)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalItems").value(5))
                .andExpect(jsonPath("$.totalPages").value(3));

        mockMvc.perform(get("/api/admin/orders").param("page", "2").param("size", "2").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].id").value(ids.get(0)))
                .andExpect(jsonPath("$.page").value(2));

        mockMvc.perform(get("/api/admin/orders").param("size", "1000").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100))
                .andExpect(jsonPath("$.items", hasSize(5)));

        mockMvc.perform(get("/api/admin/orders").param("page", "-1").with(admin()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/orders").param("size", "0").with(admin()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void csvExport_hasBomColumnsEscapingArabicFormulaProtectionAndFilters() throws Exception {
        Map<String, Object> fields = fields(productOneId, "=SUM(A1:A2)", "0612345678");
        fields.put("city", "الرباط");
        fields.put("address", "12, \"Rue\"\nAppt 3");
        fields.put("lang", "ar");
        fields.put("note", "@follow up");
        fields.put("attribution", Map.of("utmSource", "-source", "utmCampaign", "=campaign"));
        Long id = create(fields);
        // Persist the note through the admin edit endpoint (notes are admin-only).
        mockMvc.perform(patch("/api/admin/orders/{id}", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"note\": \"@follow up\"}"))
                .andExpect(status().isOk());
        createOrder(productOneId, "Other", "0699999999", null);

        MvcResult result = mockMvc.perform(get("/api/admin/orders/export.csv").with(admin()))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andReturn();
        byte[] bytes = result.getResponse().getContentAsByteArray();
        assertTrue(bytes.length > 3);
        assertEquals((byte) 0xEF, bytes[0]);
        assertEquals((byte) 0xBB, bytes[1]);
        assertEquals((byte) 0xBF, bytes[2]);
        String body = new String(bytes, StandardCharsets.UTF_8);
        assertTrue(body.startsWith("\uFEFFid,date,status,customer,phone,city,address,product,quantity,total,source,campaign,note"));
        assertTrue(body.contains("\"'=SUM(A1:A2)\""));
        assertTrue(body.contains("\"06 12 34 56 78\""));
        assertTrue(body.contains("\"الرباط\""));
        assertTrue(body.contains("\"12, \"\"Rue\"\"\nAppt 3\""));
        assertTrue(body.contains("\"حذاء\""));
        assertTrue(body.contains("\"'-source\""));
        assertTrue(body.contains("\"'=campaign\""));
        assertTrue(body.contains("\"'@follow up\""));

        // Same q filter as the list endpoint, no pagination.
        MvcResult filtered = mockMvc.perform(get("/api/admin/orders/export.csv").param("q", "Other").with(admin()))
                .andExpect(status().isOk())
                .andReturn();
        String filteredBody = new String(filtered.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
        assertTrue(filteredBody.contains("Other"));
        assertTrue(!filteredBody.contains("SUM"));

        mockMvc.perform(get("/api/admin/orders/export.csv"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void orderTimestamp_isSameInDatabaseAdminApiAndCsv() throws Exception {
        Long id = createOrder(productOneId, "Sara", "0612345678", null);
        LocalDateTime utc = LocalDateTime.of(2026, 12, 31, 23, 30, 0);
        jdbc.update("update customer_order set created_at = ? where id = ?", utc, id);

        LocalDateTime stored = jdbc.queryForObject(
                "select created_at from customer_order where id = ?",
                (rs, rowNum) -> rs.getObject(1, LocalDateTime.class), id);
        assertEquals(utc, stored);
        assertEquals(utc, orders.findById(id).orElseThrow().getCreatedAt());

        mockMvc.perform(get("/api/admin/orders/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdAt").value("2026-12-31T23:30:00"));

        String csv = new String(mockMvc.perform(get("/api/admin/orders/export.csv").with(admin()))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
        assertTrue(csv.contains("\"2026-12-31 23:30:00\""));
    }

    @Test
    void publicResponse_excludesInternalFields() throws Exception {
        Map<String, Object> fields = fields(productOneId, "Sara", "0612345678");
        fields.put("lang", "ar");
        fields.put("note", "should never be accepted on create");
        fields.put("attribution", Map.of("utmSource", "facebook"));
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(json(fields)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.lang").doesNotExist())
                .andExpect(jsonPath("$.note").doesNotExist())
                .andExpect(jsonPath("$.duplicateOfOrderId").doesNotExist())
                .andExpect(jsonPath("$.attribution").doesNotExist());
        assertNull(orders.findAll().getFirst().getNote());
    }

    @Test
    void telegram_isSentAfterCommitWithOrderDetails() throws Exception {
        Map<String, Object> fields = fields(productOneId, "Sara", "0612345678");
        fields.put("quantity", 2);
        fields.put("city", "Rabat");
        fields.put("attribution", Map.of("utmCampaign", "spring"));
        Long id = create(fields);

        ArgumentCaptor<OrderNotificationEvent> captor = ArgumentCaptor.forClass(OrderNotificationEvent.class);
        verify(telegramNotifier, timeout(3000)).notifyOrder(captor.capture());
        OrderNotificationEvent event = captor.getValue();
        assertEquals(id, event.orderId());
        assertEquals("حذاء", event.productNames().get("ar"));
        assertEquals(2, event.quantity());
        assertEquals(0, new BigDecimal("398.00").compareTo(event.total()));
        assertEquals("Rabat", event.city());
        assertEquals("spring", event.campaign());
        assertNull(event.duplicateOfOrderId());
    }

    @Test
    void telegram_isNotSentWhenTheTransactionRollsBack() throws Exception {
        Thread.sleep(250);
        Mockito.clearInvocations(telegramNotifier);
        OrderRequest request = new OrderRequest(productOneId, 1, "Sara", "0612345678", "Rabat",
                "12 rue Example", "ar", null, null, true, null, null, null);
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.executeWithoutResult(status -> {
            orderService.create(request, new OrderClientInfo("203.0.113.9", "JUnit", "http",
                    "localhost", 80));
            status.setRollbackOnly();
        });
        Thread.sleep(300);
        verifyNoInteractions(telegramNotifier);
        assertEquals(0, orders.count());
    }

    @Test
    void telegram_isNotSentForRejectedOrders() throws Exception {
        Thread.sleep(250);
        Mockito.clearInvocations(telegramNotifier);
        Map<String, Object> invalid = fields(productOneId, "Sara", "call me");
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON).content(json(invalid)))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(fields(hiddenProductId, "Sara", "0612345678"))))
                .andExpect(status().isNotFound());
        given(rateLimiter.tryAcquire(anyString())).willReturn(false);
        mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(fields(productOneId, "Sara", "0612345678"))))
                .andExpect(status().isTooManyRequests());
        Thread.sleep(300);
        verifyNoInteractions(telegramNotifier);
    }

    @Test
    void telegramFailure_doesNotAffectOrderResponse() throws Exception {
        willThrow(new RuntimeException("telegram down")).given(telegramNotifier).notifyOrder(any());
        MvcResult result = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(fields(productOneId, "Sara", "0612345678"))))
                .andExpect(status().isCreated())
                .andReturn();
        assertEquals(1, orders.count());
        verify(telegramNotifier, timeout(3000)).notifyOrder(any());
    }
    @Test
    void sortsEveryOrderColumnBothDirections_andRejectsUnknownSortOrDir() throws Exception {
        Long zara = createOrder(productOneId, "Zara", "0610000001", null);
        Long alice = createOrder(productOneId, "Alice", "0610000002", null);
        Long mike = createOrder(productOneId, "Mike", "0610000003", null);
        jdbc.update("update customer_order set city = 'Rabat', created_at = ? where id = ?",
                LocalDateTime.of(2026, 12, 1, 10, 0), zara);
        jdbc.update("update customer_order set city = 'Casablanca', created_at = ? where id = ?",
                LocalDateTime.of(2026, 12, 2, 10, 0), alice);
        jdbc.update("update customer_order set city = 'Agadir', created_at = ? where id = ?",
                LocalDateTime.of(2026, 12, 3, 10, 0), mike);
        changeStatus(alice, "CONFIRMED");

        mockMvc.perform(get("/api/admin/orders").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(mike));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "createdAt").param("dir", "asc"))
                .andExpect(jsonPath("$.items[0].id").value(zara))
                .andExpect(jsonPath("$.items[2].id").value(mike));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "createdAt").param("dir", "desc"))
                .andExpect(jsonPath("$.items[0].id").value(mike));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "customerName").param("dir", "asc"))
                .andExpect(jsonPath("$.items[0].id").value(alice))
                .andExpect(jsonPath("$.items[2].id").value(zara));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "customerName").param("dir", "desc"))
                .andExpect(jsonPath("$.items[0].id").value(zara));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "city").param("dir", "asc"))
                .andExpect(jsonPath("$.items[0].id").value(mike));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "city").param("dir", "desc"))
                .andExpect(jsonPath("$.items[0].id").value(zara));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "status").param("dir", "asc"))
                .andExpect(jsonPath("$.items[0].id").value(alice));
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "status").param("dir", "desc"))
                .andExpect(jsonPath("$.items[2].id").value(alice));

        mockMvc.perform(get("/api/admin/orders").with(admin()).param("sort", "bogus"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/orders").with(admin()).param("dir", "sideways"))
                .andExpect(status().isBadRequest());

        String csv = new String(mockMvc.perform(get("/api/admin/orders/export.csv").with(admin())
                        .param("sort", "customerName").param("dir", "asc"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);
        assertTrue(csv.indexOf("Alice") < csv.indexOf("Mike"));
        assertTrue(csv.indexOf("Mike") < csv.indexOf("Zara"));
    }

}
