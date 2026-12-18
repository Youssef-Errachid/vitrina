package com.vitrina.order;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.service.OrderRateLimiter;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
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

    private Long publishedId;
    private Long draftId;

    @BeforeEach
    void setUp() {
        clean();
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        publishedId = products.save(product(category, "runner", ProductStatus.PUBLISHED)).getId();
        draftId = products.save(product(category, "hidden", ProductStatus.DRAFT)).getId();
        given(rateLimiter.tryAcquire(anyString())).willReturn(true);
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
        // unitPrice is sent on purpose: the server must ignore it and use the product price.
        return """
                {"productId": %d, "quantity": %d, "unitPrice": 1,
                 "customerName": "  Sara  ", "phone": "%s", "city": "Rabat", "address": "12 rue Example"}
                """.formatted(productId, quantity, phone);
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
                .andExpect(jsonPath("$.total").value(398.0));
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
                .andExpect(jsonPath("$", hasSize(2)));
        mockMvc.perform(get("/api/admin/orders").param("status", "NEW").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].status").value("NEW"));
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
