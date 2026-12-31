package com.vitrina.order;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.service.OrderClientInfo;
import com.vitrina.order.service.OrderService;
import com.vitrina.order.tracking.MetaCapiSettings;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.support.InMemoryFixedWindowRateLimiter;
import com.vitrina.support.RateLimiterTestConfig;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

// Uses the real order limiters with an in-memory counter store (no Redis, fresh state per test).
@SpringBootTest
@Import(RateLimiterTestConfig.class)
class OrderRateLimitTest {

    @Autowired OrderService orderService;
    @Autowired OrderRepository orders;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;
    @Autowired InMemoryFixedWindowRateLimiter rateLimiter;

    @MockitoBean MetaCapiSettings metaCapiSettings;

    private Long publishedId;

    @BeforeEach
    void setUp() {
        rateLimiter.reset();
        clean();
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        publishedId = products.save(product(category, "runner")).getId();
    }

    @AfterEach
    void clean() {
        orders.deleteAll();
        products.deleteAll();
        categories.deleteAll();
    }

    private Product product(Category category, String slug) {
        return new Product(category, templates.findAllByOrderByIdAsc().getFirst(), slug,
                new BigDecimal("199.00"), null, ProductStatus.PUBLISHED,
                Map.of("ar", new ProductTranslation("حذاء", null),
                        "fr", new ProductTranslation("Basket", null),
                        "en", new ProductTranslation("Runner", null)));
    }

    private static OrderClientInfo client(String ip) {
        return new OrderClientInfo(ip, "JUnit", "http", "localhost", 80);
    }

    private OrderRequest request(String phone) {
        return new OrderRequest(publishedId, 1, "Sara", phone, "Rabat", "12 rue Example",
                null, null, null, false, null, null, null);
    }

    private void assertTooManyOrders(String phone, String ip) {
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> orderService.create(request(phone), client(ip)));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, error.getStatusCode());
    }

    @Test
    void phoneLimit_isThreePerWindowAcrossNormalizedFormats() {
        orderService.create(request("0612345678"), client("203.0.113.1"));
        orderService.create(request("+212 6 12 34 56 78"), client("203.0.113.2"));
        orderService.create(request("06-12-34-56-78"), client("203.0.113.3"));

        assertTooManyOrders("+212612345678", "203.0.113.4");
        assertEquals(3, orders.count());
    }


    @Test
    void invalidPhone_doesNotConsumeTheIpAllowance() {
        for (int i = 0; i < 5; i++) {
            ResponseStatusException error = assertThrows(ResponseStatusException.class,
                    () -> orderService.create(request("not-a-phone"), client("203.0.113.70")));
            assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        }

        // The IP still gets its full 30-order allowance after the rejected attempts.
        for (int i = 0; i < 30; i++) {
            orderService.create(request(String.format("06%08d", i)), client("203.0.113.70"));
        }
        assertTooManyOrders("0699999999", "203.0.113.70");
        assertEquals(30, orders.count());
    }

    @Test
    void ipLimit_isThirtyPerWindow() {
        for (int i = 0; i < 30; i++) {
            orderService.create(request(String.format("06100000%02d", i)), client("203.0.113.50"));
        }

        assertTooManyOrders("0619999999", "203.0.113.50");
        assertEquals(30, orders.count());
    }
}
