package com.vitrina.category.service;

import com.vitrina.cache.ProductCache;
import com.vitrina.category.dto.CategoryOptionResponse;
import com.vitrina.category.dto.CategoryRequest;
import com.vitrina.category.dto.CategoryResponse;
import com.vitrina.category.entity.Category;
import com.vitrina.category.mapper.CategoryMapper;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.web.AdminListSupport;
import com.vitrina.web.dto.PageResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class CategoryService {

    private static final Set<String> LANGS = Set.of("ar", "fr", "en");

    private final CategoryRepository categories;
    private final CategoryMapper mapper;
    private final ProductCache cache;
    private final JdbcTemplate jdbc;

    public CategoryService(CategoryRepository categories, CategoryMapper mapper,
                           ProductCache cache, JdbcTemplate jdbc) {
        this.categories = categories;
        this.mapper = mapper;
        this.cache = cache;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<CategoryOptionResponse> findOptions() {
        return categories.findAllByOrderBySlugAsc().stream().map(mapper::toOption).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> findPage(String q, String lang, String sort, String dir,
                                                   int page, int size) {
        int safePage = AdminListSupport.page(page);
        int safeSize = AdminListSupport.size(size);
        String language = AdminListSupport.lang(lang);
        String direction = AdminListSupport.dir(dir, "asc");
        String sortKey = sort == null ? "slug" : sort;
        if (!Set.of("slug", "name", "productCount").contains(sortKey)) {
            throw AdminListSupport.badRequest("Unknown sort");
        }

        StringBuilder where = new StringBuilder(" where 1=1");
        List<Object> filterParams = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            String term = q.trim();
            where.append(" and (locate(lower(?), lower(c.slug)) > 0")
                    .append(" or exists (select 1 from category_translation qct")
                    .append(" where qct.category_id = c.id and locate(lower(?), lower(qct.name)) > 0))");
            filterParams.add(term);
            filterParams.add(term);
        }

        Long total = jdbc.queryForObject("select count(*) from category c" + where,
                Long.class, filterParams.toArray());
        long totalItems = total == null ? 0 : total;
        List<CategoryResponse> items = List.of();
        long offset = (long) safePage * safeSize;
        if (totalItems > 0 && offset < totalItems) {
            String countExpression = "(select count(*) from product p where p.category_id = c.id)";
            StringBuilder sql = new StringBuilder("select c.id, c.slug, ")
                    .append(countExpression).append(" as product_count from category c");
            List<Object> dataParams = new ArrayList<>();
            if ("name".equals(sortKey)) {
                sql.append(" left join category_translation sct on sct.category_id = c.id and sct.lang = ?");
                dataParams.add(language);
            }
            sql.append(where);
            String orderExpression = switch (sortKey) {
                case "name" -> "lower(sct.name)";
                case "productCount" -> "product_count";
                default -> "lower(c.slug)";
            };
            sql.append(" order by ").append(orderExpression).append(" ").append(direction)
                    .append(", c.id ").append(direction)
                    .append(" limit ? offset ?");
            dataParams.addAll(filterParams);
            dataParams.add(safeSize);
            dataParams.add(offset);

            List<CategoryRow> rows = jdbc.query(sql.toString(), (rs, rowNum) -> new CategoryRow(
                    rs.getLong("id"), rs.getString("slug"), rs.getLong("product_count")), dataParams.toArray());
            List<Long> ids = rows.stream().map(CategoryRow::id).toList();
            Map<Long, Map<String, String>> names = loadNames(ids);
            items = rows.stream().map(row -> new CategoryResponse(row.id(), row.slug(),
                    names.getOrDefault(row.id(), Map.of()), row.productCount())).toList();
        }
        return PageResponse.of(items, safePage, safeSize, totalItems);
    }

    private Map<Long, Map<String, String>> loadNames(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        Map<Long, Map<String, String>> names = new HashMap<>();
        jdbc.query("select category_id, lang, name from category_translation where category_id in ("
                        + placeholders + ")",
                (java.sql.ResultSet rs) -> {
                    while (rs.next()) {
                        names.computeIfAbsent(rs.getLong(1), ignored -> new java.util.LinkedHashMap<>())
                                .put(rs.getString(2), rs.getString(3));
                    }
                    return null;
                }, ids.toArray());
        return names;
    }

    @Transactional(readOnly = true)
    public CategoryResponse findById(Long id) {
        Category category = getOrThrow(id);
        CategoryResponse response = mapper.toResponse(category);
        return new CategoryResponse(response.id(), response.slug(), response.names(), productCount(id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        Map<String, String> names = cleanNames(request.names());
        if (categories.existsBySlug(request.slug())) {
            throw conflict("Slug already used");
        }
        Category saved = categories.save(new Category(request.slug(), names));
        cache.evictAfterCommit();
        return mapper.toResponse(saved);
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = getOrThrow(id);
        Map<String, String> names = cleanNames(request.names());
        if (categories.existsBySlugAndIdNot(request.slug(), id)) {
            throw conflict("Slug already used");
        }
        category.update(request.slug(), names);
        cache.evictAfterCommit();
        CategoryResponse response = mapper.toResponse(category);
        return new CategoryResponse(response.id(), response.slug(), response.names(), productCount(id));
    }

    @Transactional
    public void delete(Long id) {
        Category category = getOrThrow(id);
        try {
            categories.delete(category);
            categories.flush();
        } catch (DataIntegrityViolationException e) {
            throw conflict("Category still has products");
        }
        cache.evictAfterCommit();
    }

    private long productCount(Long id) {
        Long count = jdbc.queryForObject("select count(*) from product where category_id = ?", Long.class, id);
        return count == null ? 0 : count;
    }

    private Category getOrThrow(Long id) {
        return categories.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private Map<String, String> cleanNames(Map<String, String> names) {
        if (!names.keySet().equals(LANGS)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "names must contain exactly ar, fr and en");
        }
        Map<String, String> cleaned = new HashMap<>();
        names.forEach((lang, name) -> cleaned.put(lang, name.trim()));
        return cleaned;
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private record CategoryRow(Long id, String slug, long productCount) {
    }
}
