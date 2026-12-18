package com.vitrina.category.service;

import com.vitrina.category.dto.CategoryRequest;
import com.vitrina.category.dto.CategoryResponse;
import com.vitrina.category.entity.Category;
import com.vitrina.category.mapper.CategoryMapper;
import com.vitrina.category.repository.CategoryRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class CategoryService {

    private static final Set<String> LANGS = Set.of("ar", "fr", "en");

    private final CategoryRepository categories;
    private final CategoryMapper mapper;

    public CategoryService(CategoryRepository categories, CategoryMapper mapper) {
        this.categories = categories;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll() {
        return categories.findAllByOrderBySlugAsc().stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse findById(Long id) {
        return mapper.toResponse(getOrThrow(id));
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        Map<String, String> names = cleanNames(request.names());
        if (categories.existsBySlug(request.slug())) {
            throw conflict("Slug already used");
        }
        return mapper.toResponse(categories.save(new Category(request.slug(), names)));
    }

    @Transactional
    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = getOrThrow(id);
        Map<String, String> names = cleanNames(request.names());
        if (categories.existsBySlugAndIdNot(request.slug(), id)) {
            throw conflict("Slug already used");
        }
        category.update(request.slug(), names);
        return mapper.toResponse(category);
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
}