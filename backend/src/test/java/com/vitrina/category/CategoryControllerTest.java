package com.vitrina.category;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CategoryControllerTest {

    private static final String BODY = """
            {"slug": "shoes", "names": {"ar": "أحذية", "fr": "Chaussures", "en": "Shoes"}}
            """;

    @Autowired MockMvc mockMvc;
    @Autowired CategoryRepository categories;

    @BeforeEach
    void setUp() {
        categories.deleteAll();
    }

    // Simulates a logged-in admin without calling the login endpoint.
    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    private Category saveShoes() {
        return categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
    }

    @Test
    void create_asAdmin_returns201() throws Exception {
        mockMvc.perform(post("/api/admin/categories").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.slug").value("shoes"))
                .andExpect(jsonPath("$.names.fr").value("Chaussures"));
    }

    @Test
    void create_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void create_missingLanguage_returns400() throws Exception {
        String body = """
                {"slug": "shoes", "names": {"ar": "أحذية", "en": "Shoes"}}
                """;
        mockMvc.perform(post("/api/admin/categories").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_invalidSlug_returns400() throws Exception {
        String body = """
                {"slug": "Bad Slug", "names": {"ar": "أحذية", "fr": "Chaussures", "en": "Shoes"}}
                """;
        mockMvc.perform(post("/api/admin/categories").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void create_duplicateSlug_returns409() throws Exception {
        saveShoes();
        mockMvc.perform(post("/api/admin/categories").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isConflict());
    }

    @Test
    void publicList_withoutToken_returnsCategories() throws Exception {
        saveShoes();
        mockMvc.perform(get("/api/public/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("shoes"))
                .andExpect(jsonPath("$[0].names.en").value("Shoes"));
    }

    @Test
    void update_asAdmin_changesSlug() throws Exception {
        Category saved = saveShoes();
        String body = """
                {"slug": "sneakers", "names": {"ar": "أحذية رياضية", "fr": "Baskets", "en": "Sneakers"}}
                """;
        mockMvc.perform(put("/api/admin/categories/" + saved.getId()).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("sneakers"))
                .andExpect(jsonPath("$.names.fr").value("Baskets"));
    }

    @Test
    void delete_asAdmin_returns204() throws Exception {
        Category saved = saveShoes();
        mockMvc.perform(delete("/api/admin/categories/" + saved.getId()).with(admin()))
                .andExpect(status().isNoContent());
        assertEquals(0, categories.count());
    }
}