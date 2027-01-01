package com.vitrina.order;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.order.notification.TelegramNotifier;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.service.OrderRateLimiter;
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
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@SpringBootTest
@AutoConfigureMockMvc
class OrderBackgroundDefaultTest {

    @Autowired MockMvc mockMvc;
    @Autowired OrderRepository orders;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    @MockitoBean OrderRateLimiter rateLimiter;
    @MockitoBean PhoneOrderRateLimiter phoneRateLimiter;
    @MockitoBean MetaCapiClient metaCapiClient;
    @MockitoBean MetaCapiSettings metaCapiSettings;
    @MockitoBean TelegramNotifier telegramNotifier;

    private Long publishedId;

    @BeforeEach
    void setUp() {
        clean();
        Mockito.reset(metaCapiClient, metaCapiSettings, telegramNotifier);
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        publishedId = products.save(new Product(category, templates.findAllByOrderByIdAsc().getFirst(), "runner",
                new BigDecimal("199.00"), null, ProductStatus.PUBLISHED,
                Map.of("ar", new ProductTranslation("حذاء", null),
                        "fr", new ProductTranslation("Basket", null),
                        "en", new ProductTranslation("Runner", null)))).getId();
        given(rateLimiter.tryAcquire(anyString())).willReturn(true);
        given(phoneRateLimiter.tryAcquire(anyString())).willReturn(true);
        given(metaCapiSettings.enabled()).willReturn(true);
    }

    @AfterEach
    void clean() {
        orders.deleteAll();
        products.deleteAll();
        categories.deleteAll();
    }

    private String body() {
        return """
                {"productId": %d, "quantity": 1, "customerName": "Sara", "phone": "0612345678",
                 "city": "Rabat", "address": "12 rue Example",
                 "eventId": "evt-default", "consent": true}
                """.formatted(publishedId);
    }

    @Test
    void default_doesNotWaitForBackgroundTasks() throws Exception {
        CountDownLatch started = new CountDownLatch(2);
        CountDownLatch release = new CountDownLatch(1);
        CountDownLatch completed = new CountDownLatch(2);
        doAnswer(invocation -> {
            started.countDown();
            release.await(5, TimeUnit.SECONDS);
            completed.countDown();
            return null;
        }).when(telegramNotifier).notifyOrder(any());
        doAnswer(invocation -> {
            started.countDown();
            release.await(5, TimeUnit.SECONDS);
            completed.countDown();
            return null;
        }).when(metaCapiClient).sendPurchase(any());

        try {
            CompletableFuture<MvcResult> request = CompletableFuture.supplyAsync(() -> {
                try {
                    return mockMvc.perform(post("/api/public/orders")
                                    .contentType(MediaType.APPLICATION_JSON).content(body()))
                            .andReturn();
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            });

            assertTrue(started.await(3, TimeUnit.SECONDS), "both background tasks should start");
            // Default await-ms is 0: the response must not wait while both tasks are still blocked.
            MvcResult result = request.get(1, TimeUnit.SECONDS);
            assertEquals(201, result.getResponse().getStatus());
            assertEquals(2, completed.getCount());
        } finally {
            release.countDown();
        }
        assertTrue(completed.await(3, TimeUnit.SECONDS));
        verify(telegramNotifier).notifyOrder(any());
        verify(metaCapiClient).sendPurchase(any());
    }
}
