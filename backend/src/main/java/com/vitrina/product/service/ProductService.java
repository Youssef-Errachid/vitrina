package com.vitrina.product.service;

import com.vitrina.cache.ProductCache;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.media.entity.Media;
import com.vitrina.media.service.MediaService;
import com.vitrina.product.dto.*;
import com.vitrina.product.entity.*;
import com.vitrina.product.mapper.ProductMapper;
import com.vitrina.product.mapper.ThemeJson;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.entity.Template;
import com.vitrina.template.repository.TemplateRepository;
import com.vitrina.web.AdminListSupport;
import com.vitrina.web.dto.PageResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private static final Set<String> LANGS = Set.of("ar", "fr", "en");

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final TemplateRepository templates;
    private final ProductMapper mapper;
    private final MediaService mediaService;
    private final ProductCache cache;
    private final JdbcTemplate jdbc;

    public ProductService(ProductRepository products, CategoryRepository categories,
                          TemplateRepository templates, ProductMapper mapper, MediaService mediaService,
                          ProductCache cache, JdbcTemplate jdbc) {
        this.products = products;
        this.categories = categories;
        this.templates = templates;
        this.mapper = mapper;
        this.mediaService = mediaService;
        this.cache = cache;
        this.jdbc = jdbc;
    }

    // ---------- public ----------

    @Transactional(readOnly = true)
    public List<ProductSummaryResponse> findPublished() {
        return List.of(cache.get("v3:list", ProductSummaryResponse[].class,
                () -> products.findByStatusAndShowOnHomeTrueOrderByIdDesc(ProductStatus.PUBLISHED)
                        .stream().map(mapper::toSummary).toArray(ProductSummaryResponse[]::new)));
    }

    @Transactional(readOnly = true)
    public ProductResponse findPublishedBySlug(String slug) {
        return cache.get("v3:product:" + slug, ProductResponse.class, () ->
                products.findBySlugAndStatus(slug, ProductStatus.PUBLISHED)
                        .map(this::toResponse)
                        .orElseThrow(this::notFound));
    }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public PageResponse<ProductSummaryResponse> findPage(String q, ProductStatus status, Long categoryId,
                                                         Long templateId, Boolean showOnHome, Long excludeId,
                                                         String ids, String lang, String sort, String dir,
                                                         int page, int size) {
        int safePage = AdminListSupport.page(page);
        int safeSize = AdminListSupport.size(size);
        String language = AdminListSupport.lang(lang);
        String direction = AdminListSupport.dir(dir, "desc");
        String sortKey = sort == null ? "id" : sort;
        if (!Set.of("id", "name", "price", "status").contains(sortKey)) {
            throw AdminListSupport.badRequest("Unknown sort");
        }
        List<Long> idFilter = AdminListSupport.ids(ids);

        StringBuilder where = new StringBuilder(" where 1=1");
        List<Object> filterParams = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            String term = q.trim();
            where.append(" and (locate(lower(?), lower(p.slug)) > 0")
                    .append(" or exists (select 1 from product_translation qpt")
                    .append(" where qpt.product_id = p.id and locate(lower(?), lower(qpt.name)) > 0))");
            filterParams.add(term);
            filterParams.add(term);
        }
        if (status != null) {
            where.append(" and p.status = ?");
            filterParams.add(status.name());
        }
        if (categoryId != null) {
            where.append(" and p.category_id = ?");
            filterParams.add(categoryId);
        }
        if (templateId != null) {
            where.append(" and p.template_id = ?");
            filterParams.add(templateId);
        }
        if (showOnHome != null) {
            where.append(" and p.show_on_home = ?");
            filterParams.add(showOnHome);
        }
        if (excludeId != null) {
            where.append(" and p.id <> ?");
            filterParams.add(excludeId);
        }
        if (idFilter != null && !idFilter.isEmpty()) {
            where.append(" and p.id in (")
                    .append(String.join(",", Collections.nCopies(idFilter.size(), "?")))
                    .append(")");
            filterParams.addAll(idFilter);
        }

        Long total = jdbc.queryForObject("select count(*) from product p" + where,
                Long.class, filterParams.toArray());
        long totalItems = total == null ? 0 : total;
        List<ProductSummaryResponse> items = List.of();
        long offset = (long) safePage * safeSize;
        if (totalItems > 0 && offset < totalItems) {
            StringBuilder sql = new StringBuilder("""
                    select p.id, p.slug, p.price, p.old_price, p.status, p.show_on_home,
                           p.category_id, tpl.code as template_code,
                           (select m.url from media m
                            where m.product_id = p.id and m.type = 'IMAGE'
                            order by m.position asc, m.id asc limit 1) as image_url
                    from product p join template tpl on tpl.id = p.template_id
                    """);
            List<Object> dataParams = new ArrayList<>();
            if ("name".equals(sortKey)) {
                sql.append(" left join product_translation spt on spt.product_id = p.id and spt.lang = ?");
                dataParams.add(language);
            }
            sql.append(where);
            String orderExpression = switch (sortKey) {
                case "name" -> "lower(spt.name)";
                case "price" -> "p.price";
                case "status" -> "p.status";
                default -> "p.id";
            };
            sql.append(" order by ").append(orderExpression).append(" ").append(direction);
            if (!"id".equals(sortKey)) {
                sql.append(", p.id ").append(direction);
            }
            sql.append(" limit ? offset ?");
            dataParams.addAll(filterParams);
            dataParams.add(safeSize);
            dataParams.add(offset);

            List<ProductRow> rows = jdbc.query(sql.toString(), (rs, rowNum) -> new ProductRow(
                    rs.getLong("id"),
                    rs.getString("slug"),
                    rs.getBigDecimal("price"),
                    rs.getBigDecimal("old_price"),
                    ProductStatus.valueOf(rs.getString("status")),
                    rs.getBoolean("show_on_home"),
                    rs.getLong("category_id"),
                    rs.getString("template_code"),
                    rs.getString("image_url")), dataParams.toArray());

            List<Long> productIds = rows.stream().map(ProductRow::id).toList();
            List<Long> categoryIds = rows.stream().map(ProductRow::categoryId).distinct().toList();
            Map<Long, Map<String, String>> names = loadProductNames(productIds);
            Map<Long, Map<String, String>> categoryNames = loadCategoryNames(categoryIds);
            items = rows.stream().map(row -> new ProductSummaryResponse(
                    row.id(), row.slug(), row.price(), row.oldPrice(), row.status(), row.showOnHome(),
                    row.categoryId(), categoryNames.getOrDefault(row.categoryId(), Map.of()),
                    names.getOrDefault(row.id(), Map.of()), row.imageUrl(), row.templateCode())).toList();
        }
        return PageResponse.of(items, safePage, safeSize, totalItems);
    }

    private Map<Long, Map<String, String>> loadProductNames(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        Map<Long, Map<String, String>> names = new HashMap<>();
        jdbc.query("select product_id, lang, name from product_translation where product_id in (" + placeholders + ")",
                rs -> {
                    names.computeIfAbsent(rs.getLong(1), ignored -> new LinkedHashMap<>())
                            .put(rs.getString(2), rs.getString(3));
                }, ids.toArray());
        return names;
    }

    private Map<Long, Map<String, String>> loadCategoryNames(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        Map<Long, Map<String, String>> names = new HashMap<>();
        jdbc.query("select category_id, lang, name from category_translation where category_id in (" + placeholders + ")",
                rs -> {
                    names.computeIfAbsent(rs.getLong(1), ignored -> new LinkedHashMap<>())
                            .put(rs.getString(2), rs.getString(3));
                }, ids.toArray());
        return names;
    }

    private record ProductRow(Long id, String slug, java.math.BigDecimal price, java.math.BigDecimal oldPrice,
                              ProductStatus status, boolean showOnHome, Long categoryId,
                              String templateCode, String imageUrl) {
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Map<String, ProductTranslation> translations = cleanTranslations(request.translations());
        List<Map<String, String>> features = cleanFeatures(request.features());
        List<Map<String, FaqTranslation>> faqs = cleanFaqs(request.faqs());
        Category category = findCategory(request.categoryId());
        Template template = findTemplate(request.templateId());
        if (products.existsBySlug(request.slug())) {
            throw conflict("Slug already used");
        }
        List<ProductReview.Data> reviews = cleanReviews(request.reviews());
        List<Long> relatedIds = checkRelated(request.relatedIds(), null);
        Product product = new Product(category, template, request.slug(), request.price(),
                request.oldPrice(), request.status(), translations);
        product.changeShowOnHome(Boolean.TRUE.equals(request.showOnHome()));
        product.replaceFeatures(features);
        product.replaceFaqs(faqs);
        product.replaceReviews(reviews == null ? List.of() : reviews);
        product.replaceRelated(relatedIds == null ? List.of() : relatedIds);
        product.changeTheme(ThemeJson.write(request.theme()));
        cache.evictAfterCommit();
        return toResponse(products.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getOrThrow(id);
        Map<String, ProductTranslation> translations = cleanTranslations(request.translations());
        List<Map<String, String>> features = cleanFeatures(request.features());
        List<Map<String, FaqTranslation>> faqs = cleanFaqs(request.faqs());
        Category category = findCategory(request.categoryId());
        Template template = findTemplate(request.templateId());
        if (products.existsBySlugAndIdNot(request.slug(), id)) {
            throw conflict("Slug already used");
        }
        List<ProductReview.Data> reviews = cleanReviews(request.reviews());
        List<Long> relatedIds = checkRelated(request.relatedIds(), id);
        product.update(category, template, request.slug(), request.price(),
                request.oldPrice(), request.status(), translations);
        if (request.showOnHome() != null) { // null = keep the current value
            product.changeShowOnHome(request.showOnHome());
        }
        product.replaceFeatures(features);
        product.replaceFaqs(faqs);
        if (reviews != null) { // null = keep the current reviews
            product.replaceReviews(reviews);
        }
        if (relatedIds != null) {
            product.replaceRelated(relatedIds);
        }
        product.changeTheme(ThemeJson.write(request.theme()));
        products.flush(); // assigns ids to new features/FAQs/reviews before mapping
        cache.evictAfterCommit();
        return toResponse(product);
    }

    // Template switch (drafts and published products): nothing but template_id changes.
    @Transactional
    public ProductResponse changeTemplate(Long id, Long templateId) {
        Product product = getOrThrow(id);
        product.changeTemplate(findTemplate(templateId));
        products.flush();
        cache.evictAfterCommit();
        return toResponse(product);
    }

    // A product that has orders can't be hard-deleted (order_item keeps a FK to it).
    @Transactional
    public void delete(Long id) {
        Product product = getOrThrow(id);
        List<Media> files = List.copyOf(product.getMedia());
        try {
            products.delete(product);
            products.flush();
        } catch (DataIntegrityViolationException e) {
            throw conflict("Product has orders, set it back to draft instead");
        }
        cache.evictAfterCommit();
        // Rows are gone; now remove the files (a failure is only logged).
        files.forEach(m -> mediaService.deleteQuietly(m.getUrl(), m.getType()));
    }

    // ---------- helpers ----------

    private ProductResponse toResponse(Product product) {
        return mapper.toResponse(product).withRelated(resolveRelated(product));
    }

    // Chosen related products that are published, in the chosen order; without a choice,
    // no related products. Drafts never appear on a page.
    private List<ProductSummaryResponse> resolveRelated(Product product) {
        List<Long> ids = product.getRelatedLinks().stream().map(RelatedLink::getRelatedId).toList();
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, Product> found = products.findAllById(ids).stream()
                .filter(p -> p.getStatus() == ProductStatus.PUBLISHED)
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        return ids.stream().map(found::get).filter(Objects::nonNull).map(mapper::toSummary).toList();
    }

    // null stays null (= keep current). Ids must exist, be distinct and not point to the product itself.
    private List<Long> checkRelated(List<Long> relatedIds, Long selfId) {
        if (relatedIds == null) {
            return null;
        }
        if (new HashSet<>(relatedIds).size() != relatedIds.size()) {
            throw badRequest("relatedIds must not contain duplicates");
        }
        if (selfId != null && relatedIds.contains(selfId)) {
            throw badRequest("A product cannot be related to itself");
        }
        if (products.findAllById(relatedIds).size() != relatedIds.size()) {
            throw badRequest("Related product not found");
        }
        return relatedIds;
    }

    private List<ProductReview.Data> cleanReviews(List<ReviewRequest> reviews) {
        if (reviews == null) {
            return null;
        }
        return reviews.stream()
                .map(r -> new ProductReview.Data(r.author().trim(), trimToNull(r.city()), r.rating(), r.body().trim()))
                .toList();
    }

    private Product getOrThrow(Long id) {
        return products.findById(id).orElseThrow(this::notFound);
    }

    private Category findCategory(Long id) {
        return categories.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found"));
    }

    private Template findTemplate(Long id) {
        return templates.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Template not found"));
    }

    private void checkLangs(Set<String> keys, String field) {
        if (!keys.equals(LANGS)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " must contain exactly ar, fr and en");
        }
    }

    private Map<String, ProductTranslation> cleanTranslations(Map<String, ProductText> texts) {
        checkLangs(texts.keySet(), "translations");
        Map<String, ProductTranslation> cleaned = new HashMap<>();
        texts.forEach((lang, t) -> cleaned.put(lang, new ProductTranslation(t.name().trim(), trimToNull(t.description()))));
        return cleaned;
    }

    private List<Map<String, String>> cleanFeatures(List<Map<String, String>> features) {
        return features.stream().map(texts -> {
            checkLangs(texts.keySet(), "features");
            Map<String, String> cleaned = new HashMap<>();
            texts.forEach((lang, text) -> cleaned.put(lang, text.trim()));
            return cleaned;
        }).toList();
    }

    private List<Map<String, FaqTranslation>> cleanFaqs(List<Map<String, FaqText>> faqs) {
        return faqs.stream().map(texts -> {
            checkLangs(texts.keySet(), "faqs");
            Map<String, FaqTranslation> cleaned = new HashMap<>();
            texts.forEach((lang, f) -> cleaned.put(lang, new FaqTranslation(f.question().trim(), f.answer().trim())));
            return cleaned;
        }).toList();
    }

    private static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}

