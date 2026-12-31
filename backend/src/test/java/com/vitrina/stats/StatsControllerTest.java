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
                .andExpect(jsonPath("$.products.items", hasSize(1))) // the idle draft is hidden
                .andExpect(jsonPath("$.products.items[0].slug").value("runner"))
                .andExpect(jsonPath("$.products.items[0].units").value(3))
                .andExpect(jsonPath("$.products.items[0].names.en").value("Runner"));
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
                .andExpect(jsonPath("$.products.items[0].orders").value(1))
                .andExpect(jsonPath("$.products.items[0].units").value(1));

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
                .andExpect(jsonPath("$.products.items[0].visits").value(60));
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

    private Product publishedProduct(Category category, String slug, String enName) {
        return products.save(new Product(category, templates.findAllByOrderByIdAsc().getFirst(), slug,
                new BigDecimal("199.00"), null, ProductStatus.PUBLISHED,
                Map.of("ar", new ProductTranslation("حذاء", null),
                        "fr", new ProductTranslation("Basket", null),
                        "en", new ProductTranslation(enName, null))));
    }

    private void visits(Product product, int count) {
        LocalDate today = stats.today();
        jdbc.update("insert into page_visit (product_id, visit_date, visit_count) values (?, ?, ?)",
                product.getId(), today, count);
    }

    @Test
    void sortsEveryColumnBothDirections_andInvalidSortOrDirIs400() throws Exception {
        Category category = categories.findAll().getFirst();
        Product alpha = publishedProduct(category, "alpha", "Alpha");
        Product beta = publishedProduct(category, "beta", "Beta");
        visits(runner, 4);
        order(runner, 3);
        visits(alpha, 2);
        order(alpha, 1);
        visits(beta, 1);
        Product noVisit = publishedProduct(category, "zero", "Zero");

        LocalDate today = stats.today();
        String from = today.minusDays(3).toString();
        String to = today.toString();
        for (String sort : java.util.List.of("visits", "orders", "units", "conversionRate", "name")) {
            for (String dir : java.util.List.of("asc", "desc")) {
                mockMvc.perform(get("/api/admin/stats").with(admin())
                                .param("from", from).param("to", to)
                                .param("sort", sort).param("dir", dir).param("lang", "en"))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.products.items", hasSize(4)));
            }
        }
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", from).param("to", to).param("sort", "name").param("dir", "asc").param("lang", "en"))
                .andExpect(jsonPath("$.products.items[0].slug").value("alpha"))
                .andExpect(jsonPath("$.products.items[1].slug").value("beta"))
                .andExpect(jsonPath("$.products.items[3].slug").value("zero"));
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", from).param("to", to).param("sort", "visits").param("dir", "asc"))
                .andExpect(jsonPath("$.products.items[0].slug").value("zero"))
                .andExpect(jsonPath("$.products.items[3].slug").value("runner"));
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("sort", "unknown"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("dir", "sideways"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/stats").with(admin()).param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.products.size").value(100));
    }

    @Test
    void conversionRate_noVisitProductsAlwaysLast_bothDirections() throws Exception {
        Category category = categories.findAll().getFirst();
        Product alpha = publishedProduct(category, "alpha", "Alpha");
        Product zero = publishedProduct(category, "zero", "Zero");
        visits(runner, 4);
        order(runner, 1); // 0.25
        visits(alpha, 2);
        order(alpha, 1); // 0.5

        LocalDate today = stats.today();
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.toString()).param("to", today.toString())
                        .param("sort", "conversionRate").param("dir", "desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.products.items[0].slug").value("alpha"))
                .andExpect(jsonPath("$.products.items[1].slug").value("runner"))
                .andExpect(jsonPath("$.products.items[2].slug").value("zero"))
                .andExpect(jsonPath("$.products.items[2].conversionRate").value(org.hamcrest.Matchers.nullValue()));
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.toString()).param("to", today.toString())
                        .param("sort", "conversionRate").param("dir", "asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.products.items[0].slug").value("runner"))
                .andExpect(jsonPath("$.products.items[1].slug").value("alpha"))
                .andExpect(jsonPath("$.products.items[2].slug").value("zero"))
                .andExpect(jsonPath("$.products.items[2].conversionRate").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void totalsArePeriodWideAndPageInvariant() throws Exception {
        Category category = categories.findAll().getFirst();
        Product alpha = publishedProduct(category, "alpha", "Alpha");
        visits(runner, 4);
        order(runner, 3);
        visits(alpha, 2);
        order(alpha, 1);
        LocalDate today = stats.today();
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.toString()).param("to", today.toString())
                        .param("size", "1").param("page", "0"))
                .andExpect(jsonPath("$.visits").value(6))
                .andExpect(jsonPath("$.orders").value(2))
                .andExpect(jsonPath("$.conversionRate").value(0.3333))
                .andExpect(jsonPath("$.products.totalItems").value(2))
                .andExpect(jsonPath("$.products.items", hasSize(1)));
        mockMvc.perform(get("/api/admin/stats").with(admin())
                        .param("from", today.toString()).param("to", today.toString())
                        .param("size", "1").param("page", "1"))
                .andExpect(jsonPath("$.visits").value(6))
                .andExpect(jsonPath("$.orders").value(2))
                .andExpect(jsonPath("$.conversionRate").value(0.3333))
                .andExpect(jsonPath("$.products.items", hasSize(1)));
    }
}
