package com.vitrina.category;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.entity.ProductStatus;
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

import java.math.BigDecimal;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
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
    @Autowired ProductRepository products;
    @Autowired TemplateRepository templates;

    @BeforeEach
    void setUp() {
        products.deleteAll();
        categories.deleteAll();
    }

    @AfterEach
    void clean() {
        products.deleteAll();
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

    private Category save(String slug, String ar, String fr, String en) {
        return categories.save(new Category(slug, Map.of("ar", ar, "fr", fr, "en", en)));
    }

    private Product product(Category category, String slug) {
        return products.save(new Product(category, templates.findAllByOrderByIdAsc().getFirst(), slug,
                new BigDecimal("199.00"), null, ProductStatus.PUBLISHED,
                Map.of("ar", new ProductTranslation("منتج", null),
                        "fr", new ProductTranslation("Produit", null),
                        "en", new ProductTranslation("Product", null))));
    }

    @Test
    void publicList_isRemoved_andAdminListRequiresToken() throws Exception {
        saveShoes();
        mockMvc.perform(get("/api/public/categories"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/categories"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminList_defaultsSearchSortCountAndOptions() throws Exception {
        Category shoes = save("shoes", "أحذية", "Chaussures", "Shoes");
        Category bags = save("bags", "حقائب", "Sacs", "Bags");
        product(shoes, "runner");
        product(shoes, "sandal");
        product(bags, "tote");

        mockMvc.perform(get("/api/admin/categories").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].slug").value("bags"))
                .andExpect(jsonPath("$.items[0].productCount").value(1))
                .andExpect(jsonPath("$.items[1].slug").value("shoes"))
                .andExpect(jsonPath("$.items[1].productCount").value(2))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.totalPages").value(1));

        mockMvc.perform(get("/api/admin/categories").with(admin())
                        .param("q", "sac"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].slug").value("bags"));
        mockMvc.perform(get("/api/admin/categories").with(admin())
                        .param("q", "%"))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mockMvc.perform(get("/api/admin/categories").with(admin())
                        .param("q", "_"))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("sort", "name").param("lang", "fr").param("dir", "asc"))
                .andExpect(jsonPath("$.items[0].slug").value("shoes"));
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("sort", "productCount").param("dir", "desc"))
                .andExpect(jsonPath("$.items[0].slug").value("shoes"));
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("sort", "slug").param("dir", "desc"))
                .andExpect(jsonPath("$.items[0].slug").value("shoes"));
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("sort", "name").param("lang", "ar").param("dir", "desc"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("sort", "unknown"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("dir", "up"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/categories").with(admin()).param("size", "200"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100));

        mockMvc.perform(get("/api/admin/categories/options").with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].slug").value("bags"))
                .andExpect(jsonPath("$[0].names.en").value("Bags"))
                .andExpect(jsonPath("$[0].productCount").doesNotExist());
        mockMvc.perform(get("/api/admin/categories/options"))
                .andExpect(status().isUnauthorized());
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