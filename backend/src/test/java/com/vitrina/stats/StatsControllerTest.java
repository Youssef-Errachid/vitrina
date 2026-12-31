package com.vitrina.stats;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.stats.service.StatsService;
import com.vitrina.support.InMemoryFixedWindowRateLimiter;
import com.vitrina.support.RateLimiterTestConfig;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(RateLimiterTestConfig.class)
class StatsControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired OrderRepository orders;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;
    @Autowired StatsService stats;
    @Autowired JdbcTemplate jdbc;
    @Autowired InMemoryFixedWindowRateLimiter rateLimiter;

    private Product runner;
    private Product draft;

    @BeforeEach
    void setUp() {
        rateLimiter.reset();
        clean();
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        runner = products.save(product(category, "runner", ProductStatus.PUBLISHED));
        draft = products.save(product(category, "hidden", ProductStatus.DRAFT));
    }

    // page_visit rows go with their product (ON DELETE CASCADE).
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

    private void order(Product product, int quantity) {
        CustomerOrder order = new CustomerOrder("Sara", "0612345678", "Rabat", "12 rue Example");
        order.addItem(product, quantity, product.getPrice());
        orders.save(order);
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    @Test
    void visitsAndOrders_giveConversionRate() throws Exception {
        for (int i = 0; i < 4; i++) {
            mockMvc.perform(post("/api/public/products/{id}/visits", runner.getId()))
                    .andExpect(status().isNoContent());
        }
        order(runner, 3);

        LocalDate today = stats.today();
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.minusDays(6).toString()).param("to", today.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visits").value(4))
                .andExpect(jsonPath("$.orders").value(1))
                .andExpect(jsonPath("$.conversionRate").value(0.25))
                .andExpect(jsonPath("$.products", hasSize(1))) // the idle draft is hidden
                .andExpect(jsonPath("$.products[0].slug").value("runner"))
                .andExpect(jsonPath("$.products[0].units").value(3))
                .andExpect(jsonPath("$.products[0].names.en").value("Runner"));
    }

    @Test
    void orderAt2330Utc_isCountedOnThatSameUtcDay() throws Exception {
        CustomerOrder order = new CustomerOrder("Sara", "0612345678", "Rabat", "12 rue Example");
        order.addItem(runner, 1, runner.getPrice());
        CustomerOrder saved = orders.save(order);
        jdbc.update("update customer_order set created_at = ? where id = ?",
                LocalDateTime.of(2026, 12, 31, 23, 30), saved.getId());

        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", "2026-12-31").param("to", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders").value(1))
                .andExpect(jsonPath("$.products[0].orders").value(1))
                .andExpect(jsonPath("$.products[0].units").value(1));

        // It must not leak into the next UTC day.
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", "2027-01-01").param("to", "2027-01-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders").value(0));
    }

    @Test
    void visitsAboveTheIpLimit_return204ButAreNotCounted() throws Exception {
        for (int i = 0; i < 60; i++) {
            mockMvc.perform(post("/api/public/products/{id}/visits", runner.getId()))
                    .andExpect(status().isNoContent());
        }
        mockMvc.perform(post("/api/public/products/{id}/visits", runner.getId()))
                .andExpect(status().isNoContent());

        LocalDate today = stats.today();
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.toString()).param("to", today.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visits").value(60))
                .andExpect(jsonPath("$.products[0].visits").value(60));
    }

    @Test
    void defaultPeriod_isLast30Days() throws Exception {
        mockMvc.perform(get("/api/admin/stats").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.to").value(stats.today().toString()))
                .andExpect(jsonPath("$.from").value(stats.today().minusDays(29).toString()))
                .andExpect(jsonPath("$.conversionRate").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void visitOnDraft_returns404() throws Exception {
        mockMvc.perform(post("/api/public/products/{id}/visits", draft.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void reversedPeriod_returns400() throws Exception {
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("from", "2026-12-10").param("to", "2026-12-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void stats_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/stats"))
                .andExpect(status().isUnauthorized());
    }
}
