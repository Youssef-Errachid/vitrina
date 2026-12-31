package com.vitrina.stats.service;

import com.vitrina.product.entity.ProductStatus;
import com.vitrina.ratelimit.FixedWindowRateLimiter;
import com.vitrina.stats.dto.ProductStats;
import com.vitrina.stats.dto.StatsResponse;
import com.vitrina.web.AdminListSupport;
import com.vitrina.web.dto.PageResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

// Visits, orders and conversion rate per product (cahier §4.3 "Statistics").
@Service
public class StatsService {

    private static final long MAX_DAYS = 366;
    private static final Set<String> SORTS = Set.of("visits", "orders", "units", "conversionRate", "name");

    // Only products visible in the admin list: all published products plus drafts with activity.
    private static final String AGGREGATE_FROM = """
            from product p
            left join (
                select product_id, sum(visit_count) as visits
                from page_visit
                where visit_date between ? and ?
                group by product_id
            ) v on v.product_id = p.id
            left join (
                select oi.product_id, count(distinct o.id) as orders_count, sum(oi.quantity) as units_count
                from order_item oi join customer_order o on o.id = oi.order_id
                where o.created_at >= ? and o.created_at < ?
                group by oi.product_id
            ) o on o.product_id = p.id
            where p.status = 'PUBLISHED'
               or coalesce(v.visits, 0) > 0
               or coalesce(o.orders_count, 0) > 0
            """;

    private final JdbcTemplate jdbc;
    private final ZoneId zone;
    private final FixedWindowRateLimiter rateLimiter;
    private final int maxVisits;
    private final Duration visitWindow;

    public StatsService(JdbcTemplate jdbc,
                        @Value("${app.timezone:UTC}") String zone,
                        FixedWindowRateLimiter rateLimiter,
                        @Value("${app.visits.rate-limit.max:60}") int maxVisits,
                        @Value("${app.visits.rate-limit.window-minutes:10}") long visitWindowMinutes) {
        this.jdbc = jdbc;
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
    public StatsResponse stats(LocalDate from, LocalDate to, String lang, String sort, String dir,
                               int page, int size) {
        if (from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "from must be before to");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The period can be at most one year");
        }
        int safePage = AdminListSupport.page(page);
        int safeSize = AdminListSupport.size(size);
        String language = AdminListSupport.lang(lang);
        String direction = AdminListSupport.dir(dir, "desc");
        String sortKey = sort == null ? "visits" : sort;
        if (!SORTS.contains(sortKey)) {
            throw AdminListSupport.badRequest("Unknown sort");
        }

        LocalDateTime start = from.atStartOfDay();
        LocalDateTime endExclusive = to.plusDays(1).atStartOfDay();

        Long totalRows = jdbc.queryForObject("select count(*) " + AGGREGATE_FROM, Long.class,
                from, to, start, endExclusive);
        long totalItems = totalRows == null ? 0 : totalRows;
        Map<String, Object> totals = jdbc.queryForMap("""
                select coalesce(sum(coalesce(v.visits, 0)), 0) as visits,
                       coalesce(sum(coalesce(o.orders_count, 0)), 0) as orders_count
                """ + AGGREGATE_FROM, from, to, start, endExclusive);
        long totalVisits = ((Number) totals.get("visits")).longValue();
        long totalOrders = ((Number) totals.get("orders_count")).longValue();

        List<ProductStats> rows = new ArrayList<>();
        long offset = (long) safePage * safeSize;
        if (totalItems > 0 && offset < totalItems) {
            StringBuilder sql = new StringBuilder("""
                    select p.id, p.slug, p.status,
                           coalesce(v.visits, 0) as visits_count,
                           coalesce(o.orders_count, 0) as orders_count,
                           coalesce(o.units_count, 0) as units_count
                    """).append(AGGREGATE_FROM);
            List<Object> params = new ArrayList<>(List.of(from, to, start, endExclusive));
            // The language join is added after the aggregate joins so it can filter only the sort column.
            String pageSql;
            if ("name".equals(sortKey)) {
                pageSql = sql.toString().replace(
                        "where p.status = 'PUBLISHED'",
                        "left join product_translation spt on spt.product_id = p.id and spt.lang = ?\n            where p.status = 'PUBLISHED'");
                params.add(language);
            } else {
                pageSql = sql.toString();
            }
            StringBuilder ordered = new StringBuilder(pageSql);
            if ("conversionRate".equals(sortKey)) {
                ordered.append(" order by case when coalesce(v.visits, 0) = 0 then 1 else 0 end asc, ")
                        .append("case when coalesce(v.visits, 0) = 0 then 0 else ")
                        .append("(coalesce(o.orders_count, 0) * 1.0) / coalesce(v.visits, 0) end ")
                        .append(direction)
                        .append(", p.id ").append(direction);
            } else {
                String expression = switch (sortKey) {
                    case "orders" -> "coalesce(o.orders_count, 0)";
                    case "units" -> "coalesce(o.units_count, 0)";
                    case "name" -> "lower(spt.name)";
                    default -> "coalesce(v.visits, 0)";
                };
                ordered.append(" order by ").append(expression).append(" ").append(direction)
                        .append(", p.id ").append(direction);
            }
            ordered.append(" limit ? offset ?");
            params.add(safeSize);
            params.add(offset);

            List<StatsRow> rawRows = jdbc.query(ordered.toString(), (rs, rowNum) -> new StatsRow(
                    rs.getLong("id"), rs.getString("slug"),
                    ProductStatus.valueOf(rs.getString("status")),
                    rs.getLong("visits_count"), rs.getLong("orders_count"), rs.getLong("units_count")),
                    params.toArray());
            List<Long> ids = rawRows.stream().map(StatsRow::id).toList();
            Map<Long, Map<String, String>> names = loadNames(ids);
            rows = rawRows.stream().map(row -> new ProductStats(
                    row.id(), row.slug(), names.getOrDefault(row.id(), Map.of()), row.status(),
                    row.visits(), row.orders(), row.units(), rate(row.orders(), row.visits()))).toList();
        }

        return new StatsResponse(from, to, totalVisits, totalOrders, rate(totalOrders, totalVisits),
                PageResponse.of(rows, safePage, safeSize, totalItems));
    }

    private Map<Long, Map<String, String>> loadNames(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        Map<Long, Map<String, String>> names = new HashMap<>();
        jdbc.query("select product_id, lang, name from product_translation where product_id in ("
                        + placeholders + ")",
                (java.sql.ResultSet rs) -> {
                    while (rs.next()) {
                        names.computeIfAbsent(rs.getLong(1), ignored -> new LinkedHashMap<>())
                                .put(rs.getString(2), rs.getString(3));
                    }
                    return null;
                }, ids.toArray());
        return names;
    }

    private static Double rate(long orders, long visits) {
        return visits == 0 ? null : Math.round(orders * 10000.0 / visits) / 10000.0;
    }

    private record StatsRow(Long id, String slug, ProductStatus status,
                            long visits, long orders, long units) {
    }
}
