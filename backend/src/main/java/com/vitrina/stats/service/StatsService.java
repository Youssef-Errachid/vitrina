package com.vitrina.stats.service;

import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.ratelimit.FixedWindowRateLimiter;
import com.vitrina.stats.dto.ProductStats;
import com.vitrina.stats.dto.StatsResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

// Visits, orders and conversion rate per product (cahier §4.3 "Statistics").
@Service
public class StatsService {

    private static final long MAX_DAYS = 366;

    private final JdbcTemplate jdbc;
    private final ProductRepository products;
    private final ZoneId zone;
    private final FixedWindowRateLimiter rateLimiter;
    private final int maxVisits;
    private final Duration visitWindow;

    public StatsService(JdbcTemplate jdbc, ProductRepository products,
                        @Value("${app.timezone:Africa/Casablanca}") String zone,
                        FixedWindowRateLimiter rateLimiter,
                        @Value("${app.visits.rate-limit.max:60}") int maxVisits,
                        @Value("${app.visits.rate-limit.window-minutes:10}") long visitWindowMinutes) {
        this.jdbc = jdbc;
        this.products = products;
        this.zone = ZoneId.of(zone);
        this.rateLimiter = rateLimiter;
        this.maxVisits = maxVisits;
        this.visitWindow = Duration.ofMinutes(visitWindowMinutes);
    }

    public LocalDate today() {
        return LocalDate.now(zone);
    }

    // One row per product and day in page_visit; only published products are counted.
    @Transactional
    public void recordVisit(Long productId, String clientIp) {
        Integer published = jdbc.queryForObject(
                "SELECT COUNT(*) FROM product WHERE id = ? AND status = ?",
                Integer.class, productId, ProductStatus.PUBLISHED.name());
        if (published == null || published == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
        }
        String key = "rate:visits:" + (clientIp == null ? "" : clientIp);
        if (!rateLimiter.tryAcquire(key, maxVisits, visitWindow).allowed()) {
            return;
        }
        jdbc.update("""
                INSERT INTO page_visit (product_id, visit_date, visit_count) VALUES (?, ?, 1)
                ON DUPLICATE KEY UPDATE visit_count = visit_count + 1
                """, productId, today());
    }

    @Transactional(readOnly = true)
    public StatsResponse stats(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be before to");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The period can be at most one year");
        }

        Map<Long, Long> visits = new HashMap<>();
        jdbc.query("""
                SELECT product_id, SUM(visit_count) FROM page_visit
                WHERE visit_date BETWEEN ? AND ? GROUP BY product_id
                """, rs -> {
            visits.put(rs.getLong(1), rs.getLong(2));
        }, from, to);

        // Orders placed in the period, whatever their status now.
        Map<Long, long[]> orders = new HashMap<>(); // productId -> {orders, units}
        jdbc.query("""
                SELECT oi.product_id, COUNT(DISTINCT o.id), SUM(oi.quantity)
                FROM order_item oi JOIN customer_order o ON o.id = oi.order_id
                WHERE o.created_at >= ? AND o.created_at < ?
                GROUP BY oi.product_id
                """, rs -> {
            orders.put(rs.getLong(1), new long[]{rs.getLong(2), rs.getLong(3)});
        }, from.atStartOfDay(), to.plusDays(1).atStartOfDay());

        List<ProductStats> rows = new ArrayList<>();
        for (Product p : products.findAll()) {
            long v = visits.getOrDefault(p.getId(), 0L);
            long[] o = orders.getOrDefault(p.getId(), new long[]{0, 0});
            if (p.getStatus() != ProductStatus.PUBLISHED && v == 0 && o[0] == 0) {
                continue; // hide drafts that have no activity
            }
            rows.add(new ProductStats(p.getId(), p.getSlug(), names(p.getTranslations()), p.getStatus(),
                    v, o[0], o[1], rate(o[0], v)));
        }
        rows.sort(Comparator.comparingLong(ProductStats::visits).reversed()
                .thenComparing(Comparator.comparingLong(ProductStats::orders).reversed()));

        long totalVisits = rows.stream().mapToLong(ProductStats::visits).sum();
        long totalOrders = rows.stream().mapToLong(ProductStats::orders).sum();
        return new StatsResponse(from, to, totalVisits, totalOrders, rate(totalOrders, totalVisits), rows);
    }

    private static Double rate(long orders, long visits) {
        return visits == 0 ? null : Math.round(orders * 10000.0 / visits) / 10000.0;
    }

    private static Map<String, String> names(Map<String, ProductTranslation> translations) {
        Map<String, String> names = new HashMap<>();
        translations.forEach((lang, t) -> names.put(lang, t.getName()));
        return names;
    }
}
