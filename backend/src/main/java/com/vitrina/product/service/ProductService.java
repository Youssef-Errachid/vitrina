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
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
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

    public ProductService(ProductRepository products, CategoryRepository categories,
                          TemplateRepository templates, ProductMapper mapper, MediaService mediaService,
                          ProductCache cache) {
        this.products = products;
        this.categories = categories;
        this.templates = templates;
        this.mapper = mapper;
        this.mediaService = mediaService;
        this.cache = cache;
    }

    // ---------- public ----------

    @Transactional(readOnly = true)
    public List<ProductSummaryResponse> findPublished(Long categoryId, String search) {
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        if (cleanSearch != null) { // searches are too varied to be worth caching
            return searchPublished(categoryId, cleanSearch);
        }
        String key = "list:" + (categoryId == null ? "all" : categoryId);
        return List.of(cache.get(key, ProductSummaryResponse[].class,
                () -> searchPublished(categoryId, null).toArray(ProductSummaryResponse[]::new)));
    }

    private List<ProductSummaryResponse> searchPublished(Long categoryId, String search) {
        return products.search(ProductStatus.PUBLISHED, categoryId, search)
                .stream().map(mapper::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse findPublishedBySlug(String slug) {
        return cache.get("product:" + slug, ProductResponse.class, () ->
                products.findBySlugAndStatus(slug, ProductStatus.PUBLISHED)
                        .map(this::toResponse)
                        .orElseThrow(this::notFound));
    }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public List<ProductSummaryResponse> findAll() {
        return products.findAllByOrderByIdDesc().stream().map(mapper::toSummary).toList();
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
    // the latest published products of the same category. Drafts never appear on a page.
    private List<ProductSummaryResponse> resolveRelated(Product product) {
        List<Long> ids = product.getRelatedLinks().stream().map(RelatedLink::getRelatedId).toList();
        if (ids.isEmpty()) {
            if (product.getId() == null) {
                return List.of();
            }
            return products.findTop4ByCategoryIdAndStatusAndIdNotOrderByIdDesc(
                            product.getCategory().getId(), ProductStatus.PUBLISHED, product.getId())
                    .stream().map(mapper::toSummary).toList();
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

