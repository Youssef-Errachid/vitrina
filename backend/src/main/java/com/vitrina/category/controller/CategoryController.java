package com.vitrina.category.controller;

import com.vitrina.category.dto.CategoryOptionResponse;
import com.vitrina.category.dto.CategoryRequest;
import com.vitrina.category.dto.CategoryResponse;
import com.vitrina.category.service.CategoryService;
import com.vitrina.web.dto.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class CategoryController {

    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    @GetMapping("/api/admin/categories")
    public PageResponse<CategoryResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "fr") String lang,
            @RequestParam(defaultValue = "slug") String sort,
            @RequestParam(defaultValue = "asc") String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.findPage(q, lang, sort, dir, page, size);
    }

    @GetMapping("/api/admin/categories/options")
    public List<CategoryOptionResponse> options() {
        return service.findOptions();
    }

    @GetMapping("/api/admin/categories/{id}")
    public CategoryResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping("/api/admin/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@Valid @RequestBody CategoryRequest request) {
        return service.create(request);
    }

    @PutMapping("/api/admin/categories/{id}")
    public CategoryResponse update(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/api/admin/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
