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
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

@SpringBootTest(properties = "app.background.await-ms=600")
@AutoConfigureMockMvc
class OrderBackgroundAwaitTest {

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

    private String body(String eventId) {
        return """
                {"productId": %d, "quantity": 1, "customerName": "Sara", "phone": "0612345678",
                 "city": "Rabat", "address": "12 rue Example",
                 "eventId": "%s", "consent": true}
                """.formatted(publishedId, eventId);
    }

    private CompletableFuture<MvcResult> postOrder(String eventId) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                return mockMvc.perform(post("/api/public/orders")
                                .contentType(MediaType.APPLICATION_JSON).content(body(eventId)))
                        .andReturn();
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
        });
    }

    @Test
    void withAwait_waitsUntilBothTasksAreDone() throws Exception {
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

        CompletableFuture<MvcResult> request = postOrder("evt-wait");
        try {
            assertTrue(started.await(3, TimeUnit.SECONDS), "both background tasks should start");
            // While both tasks are blocked the response must still be pending.
            assertFalse(request.isDone());
            release.countDown();
            MvcResult result = request.get(3, TimeUnit.SECONDS);
            assertEquals(201, result.getResponse().getStatus());
            assertEquals(0, completed.getCount());
        } finally {
            release.countDown();
        }
        verify(telegramNotifier).notifyOrder(any());
        verify(metaCapiClient).sendPurchase(any());
    }

    @Test
    void slowTask_stopsWaitingAtLimitAndOrderStillReturns201() throws Exception {
        CountDownLatch started = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        CountDownLatch completed = new CountDownLatch(1);
        doAnswer(invocation -> {
            started.countDown();
            release.await(5, TimeUnit.SECONDS);
            completed.countDown();
            return null;
        }).when(telegramNotifier).notifyOrder(any());

        long start = System.nanoTime();
        CompletableFuture<MvcResult> request = postOrder("evt-slow");
        try {
            assertTrue(started.await(3, TimeUnit.SECONDS));
            MvcResult result = request.get(3, TimeUnit.SECONDS);
            long elapsedMs = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);
            assertEquals(201, result.getResponse().getStatus());
            assertTrue(elapsedMs >= 400, "should wait up to the limit, elapsed=" + elapsedMs);
            assertTrue(elapsedMs < 3000, "should stop waiting at the limit, elapsed=" + elapsedMs);
            verify(metaCapiClient, org.mockito.Mockito.timeout(1000)).sendPurchase(any());
            assertEquals(1, completed.getCount(), "slow task is still running");
        } finally {
            release.countDown();
        }
        assertTrue(completed.await(3, TimeUnit.SECONDS));
        assertEquals(1, orders.count());
    }
}
