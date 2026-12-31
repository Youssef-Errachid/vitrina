package com.vitrina.product.controller;

import com.vitrina.product.dto.ProductRequest;
import com.vitrina.product.dto.ProductResponse;
import com.vitrina.product.dto.ProductSummaryResponse;
import com.vitrina.product.dto.TemplateChangeRequest;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.service.ProductService;
import com.vitrina.web.dto.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    // Home page: published products with showOnHome=true, newest first
    @GetMapping("/api/public/products")
    public List<ProductSummaryResponse> listPublished() {
        return service.findPublished();
    }

    // Product landing page (/p/{slug} on the frontend); drafts return 404
    @GetMapping("/api/public/products/{slug}")
    public ProductResponse getPublished(@PathVariable String slug) {
        return service.findPublishedBySlug(slug);
    }

    @GetMapping("/api/admin/products")
    public PageResponse<ProductSummaryResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long templateId,
            @RequestParam(required = false) Boolean showOnHome,
            @RequestParam(required = false) Long excludeId,
            @RequestParam(required = false) String ids,
            @RequestParam(defaultValue = "fr") String lang,
            @RequestParam(defaultValue = "id") String sort,
            @RequestParam(defaultValue = "desc") String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.findPage(q, status, categoryId, templateId, showOnHome, excludeId,
                ids, lang, sort, dir, page, size);
    }

    @GetMapping("/api/admin/products/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping("/api/admin/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponse create(@Valid @RequestBody ProductRequest request) {
        return service.create(request);
    }

    @PutMapping("/api/admin/products/{id}")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return service.update(id, request);
    }

    // Switches the landing-page template without touching any product data.
    @PutMapping("/api/admin/products/{id}/template")
    public ProductResponse changeTemplate(@PathVariable Long id, @Valid @RequestBody TemplateChangeRequest request) {
        return service.changeTemplate(id, request.templateId());
    }

    @DeleteMapping("/api/admin/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}

