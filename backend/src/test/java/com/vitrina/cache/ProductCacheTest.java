package com.vitrina.cache;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Checks that public reads use the cache and that admin saves clear it (with an in-memory cache instead of Redis).
@SpringBootTest
@AutoConfigureMockMvc
@Import(ProductCacheTest.InMemoryCacheConfig.class)
class ProductCacheTest {

    @TestConfiguration
    static class InMemoryCacheConfig {
        @Bean
        @Primary
        ProductCache inMemoryProductCache() {
            return new ProductCache() {
                private final Map<String, Object> entries = new ConcurrentHashMap<>();

                @Override
                public <T> T get(String key, Class<T> type, Supplier<T> loader) {
                    Object cached = entries.get(key);
                    if (cached != null) {
                        return type.cast(cached);
                    }
                    T value = loader.get();
                    entries.put(key, value);
                    return value;
                }

                @Override
                public void evictAll() {
                    entries.clear();
                }
            };
        }
    }

    @Autowired MockMvc mockMvc;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;
    @Autowired JdbcTemplate jdbc;
    @Autowired ProductCache cache;

    private Long categoryId;
    private Long templateId;

    @BeforeEach
    void setUp() {
        clean();
        categoryId = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes"))).getId();
        templateId = templates.findAllByOrderByIdAsc().getFirst().getId();
    }

    @AfterEach
    void clean() {
        products.deleteAll();
        categories.deleteAll();
        cache.evictAll();
    }

    private String body(String enName) {
        return body(enName, true);
    }

    private String body(String enName, boolean showOnHome) {
        return """
                {"categoryId": %d, "templateId": %d, "slug": "runner", "price": 199, "status": "PUBLISHED",
                 "showOnHome": %s,
                 "translations": {"ar": {"name": "حذاء"}, "fr": {"name": "Basket"}, "en": {"name": "%s"}},
                 "features": [], "faqs": []}
                """.formatted(categoryId, templateId, showOnHome, enName);
    }

    @Test
    void publicProduct_comesFromCache_untilAdminSaves() throws Exception {
        String created = mockMvc.perform(post("/api/admin/products")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(created, "$.id")).longValue();

        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(jsonPath("$.translations.en.name").value("Runner"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(jsonPath("$[0].names.en").value("Runner"));

        // Change the row behind the app's back: the cached copies are still served.
        jdbc.update("update product_translation set name = 'Changed in DB' where lang = 'en'");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(jsonPath("$.translations.en.name").value("Runner"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(jsonPath("$[0].names.en").value("Runner"));

        // An admin save clears the cache.
        mockMvc.perform(put("/api/admin/products/{id}", id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner 2")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(jsonPath("$.translations.en.name").value("Runner 2"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(jsonPath("$[0].names.en").value("Runner 2"));
    }

    @Test
    void unknownProduct_isNotCached() throws Exception {
        mockMvc.perform(get("/api/public/products/runner")).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/products")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner")))
                .andExpect(status().isCreated());
        mockMvc.perform(get("/api/public/products/runner")).andExpect(status().isOk());
    }

    @Test
    void changingShowOnHome_refreshesCachedList() throws Exception {
        String created = mockMvc.perform(post("/api/admin/products")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(created, "$.id")).longValue();

        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("runner"));
        mockMvc.perform(put("/api/admin/products/{id}", id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner", false)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(put("/api/admin/products/{id}", id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner", true)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("runner"));
    }
    @Test
    void categoryRename_refreshesCachedProductCategoryNames() throws Exception {
        String created = mockMvc.perform(post("/api/admin/products")
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content(body("Runner")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(created, "$.id")).longValue();
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryNames.en").value("Shoes"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].categoryNames.en").value("Shoes"));
        mockMvc.perform(put("/api/admin/categories/{id}", categoryId)
                        .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"slug\": \"shoes\", \"names\": {\"ar\": \"أحذية\", \"fr\": \"Baskets\", \"en\": \"Sneakers\"}}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryNames.en").value("Sneakers"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].categoryNames.en").value("Sneakers"));
        mockMvc.perform(get("/api/admin/products").with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].categoryNames.en").value("Sneakers"));
    }

}
