package com.vitrina.cache;

import com.vitrina.media.dto.MediaResponse;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.product.dto.ProductResponse;
import com.vitrina.product.dto.ProductText;
import com.vitrina.product.dto.ThemeConfig;
import com.vitrina.product.entity.ProductStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class RedisProductCacheTest {

    private final StringRedisTemplate redis = mock(StringRedisTemplate.class);
    @SuppressWarnings("unchecked")
    private final ValueOperations<String, String> values = mock(ValueOperations.class);
    private RedisProductCache cache;

    private static final ProductResponse PRODUCT = new ProductResponse(1L, "runner", new BigDecimal("199.00"),
            new BigDecimal("299.00"), ProductStatus.PUBLISHED, false, 2L, Map.of("fr", "Chaussures"), 3L, "marketplace",
            Map.of("ar", new ProductText("حذاء", null), "fr", new ProductText("Basket", "Léger")),
            List.of(), List.of(), List.of(new MediaResponse(7L, MediaKind.IMAGE, "https://x/y.jpg", 0)),
            new ThemeConfig("#ff6600", true, false, true), List.of(), List.of(), List.of());

    @BeforeEach
    void setUp() {
        when(redis.opsForValue()).thenReturn(values);
        cache = new RedisProductCache(redis, JsonMapper.builder().build(), 60);
    }

    @Test
    void miss_loadsAndStoresJson_thenHit_skipsLoader() {
        when(values.get(RedisProductCache.VERSION_KEY)).thenReturn("4");
        AtomicInteger loads = new AtomicInteger();

        ProductResponse first = cache.get("product:runner", ProductResponse.class, () -> {
            loads.incrementAndGet();
            return PRODUCT;
        });
        assertEquals(PRODUCT, first);

        var json = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(values).set(eq("cache:products:v4:product:runner"), json.capture(), eq(Duration.ofMinutes(60)));

        when(values.get("cache:products:v4:product:runner")).thenReturn(json.getValue());
        ProductResponse second = cache.get("product:runner", ProductResponse.class, () -> {
            loads.incrementAndGet();
            return PRODUCT;
        });
        assertEquals(PRODUCT, second); // same data after the JSON round trip (records, BigDecimal, enums)
        assertEquals(1, loads.get());
    }

    @Test
    void redisDown_fallsBackToLoader() {
        when(values.get(anyString())).thenThrow(new RedisConnectionFailureException("down"));
        assertEquals(PRODUCT, cache.get("product:runner", ProductResponse.class, () -> PRODUCT));
        verify(values, never()).set(anyString(), anyString(), any(Duration.class));
    }

    @Test
    void evictAll_bumpsTheVersion() {
        cache.evictAll();
        verify(values).increment(RedisProductCache.VERSION_KEY);
    }
}

