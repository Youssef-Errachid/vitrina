package com.vitrina.product;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProductControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    private Long categoryId;
    private Long templateId;

    @BeforeEach
    void setUp() {
        clean();
        categoryId = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes"))).getId();
        templateId = templates.findAllByOrderByIdAsc().getFirst().getId(); // seeded by Flyway V2
    }

    // Products reference categories, so remove them first; other test classes call categories.deleteAll().
    @AfterEach
    void clean() {
        products.deleteAll();
        categories.deleteAll();
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    private String body(String slug, String status, String enName) {
        return """
                {
                  "categoryId": %d,
                  "templateId": %d,
                  "slug": "%s",
                  "price": 199.00,
                  "oldPrice": 299.00,
                  "status": "%s",
                  "translations": {
                    "ar": {"name": "حذاء", "description": "وصف"},
                    "fr": {"name": "Chaussure", "description": "Description"},
                    "en": {"name": "%s", "description": "Description"}
                  },
                  "features": [
                    {"ar": "مريح", "fr": "Confortable", "en": "Comfortable"},
                    {"ar": "خفيف", "fr": "Léger", "en": "Light"}
                  ],
                  "faqs": [
                    {"ar": {"question": "س", "answer": "ج"},
                     "fr": {"question": "Q", "answer": "R"},
                     "en": {"question": "Q", "answer": "A"}}
                  ]
                }
                """.formatted(categoryId, templateId, slug, status, enName);
    }

    private Long create(String slug, String status, String enName) throws Exception {
        String response = mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body(slug, status, enName)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    @Test
    void create_asAdmin_returns201() throws Exception {
        mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body("runner", "DRAFT", "Runner")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.slug").value("runner"))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.categoryId").value(categoryId.intValue()))
                .andExpect(jsonPath("$.translations.fr.name").value("Chaussure"))
                .andExpect(jsonPath("$.features", hasSize(2)))
                .andExpect(jsonPath("$.features[0].texts.en").value("Comfortable"))
                .andExpect(jsonPath("$.features[1].position").value(1))
                .andExpect(jsonPath("$.faqs[0].texts.en.answer").value("A"));
    }

    @Test
    void create_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON).content(body("runner", "DRAFT", "Runner")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void create_missingLanguage_returns400() throws Exception {
        String body = body("runner", "DRAFT", "Runner")
                .replace("\"ar\": {\"name\": \"حذاء\", \"description\": \"وصف\"},", "");
        mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_negativePrice_returns400() throws Exception {
        String body = body("runner", "DRAFT", "Runner").replace("\"price\": 199.00", "\"price\": -1");
        mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_unknownCategory_returns400() throws Exception {
        String body = body("runner", "DRAFT", "Runner")
                .replace("\"categoryId\": " + categoryId, "\"categoryId\": 999999");
        mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_duplicateSlug_returns409() throws Exception {
        create("runner", "DRAFT", "Runner");
        mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body("runner", "DRAFT", "Runner")))
                .andExpect(status().isConflict());
    }

    @Test
    void publicGet_draft_returns404() throws Exception {
        create("runner", "DRAFT", "Runner");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isNotFound());
    }

    @Test
    void publicGet_published_returnsProduct() throws Exception {
        create("runner", "PUBLISHED", "Runner");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("runner"))
                .andExpect(jsonPath("$.templateCode").isNotEmpty())
                .andExpect(jsonPath("$.translations.en.name").value("Runner"));
    }

    @Test
    void publicList_returnsOnlyPublished_andSearchesByName() throws Exception {
        create("runner", "PUBLISHED", "Runner");
        create("boot", "PUBLISHED", "Boot");
        create("hidden", "DRAFT", "Hidden runner");

        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(get("/api/public/products").param("q", "RUN").param("categoryId", categoryId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].slug").value("runner"))
                .andExpect(jsonPath("$[0].names.en").value("Runner"));
    }

    @Test
    void update_asAdmin_replacesFeaturesAndStatus() throws Exception {
        Long id = create("runner", "DRAFT", "Runner");
        String body = body("runner-2", "PUBLISHED", "Runner 2")
                .replace(",\n    {\"ar\": \"خفيف\", \"fr\": \"Léger\", \"en\": \"Light\"}", "");
        mockMvc.perform(put("/api/admin/products/" + id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("runner-2"))
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.features", hasSize(1)))
                .andExpect(jsonPath("$.features[0].id").isNumber());
    }

    @Test
    void delete_asAdmin_returns204() throws Exception {
        Long id = create("runner", "DRAFT", "Runner");
        mockMvc.perform(delete("/api/admin/products/" + id).with(admin()))
                .andExpect(status().isNoContent());
        assertEquals(0, products.count());
    }

    @Test
    void templates_asAdmin_returnsSeededTemplates() throws Exception {
        mockMvc.perform(get("/api/admin/templates").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].code").value("marketplace"))
                .andExpect(jsonPath("$[0].description").isNotEmpty())
                .andExpect(jsonPath("$[1].code").value("editorial"))
                .andExpect(jsonPath("$[2].code").value("spotlight"))
                .andExpect(jsonPath("$[2].description").isNotEmpty())
                .andExpect(jsonPath("$[3].code").value("gallery"));
    }
}

