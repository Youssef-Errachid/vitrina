package com.vitrina.product;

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

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// theme_config: template colour and visible sections (cahier §5).
@SpringBootTest
@AutoConfigureMockMvc
class ProductThemeTest {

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
        templateId = templates.findAllByOrderByIdAsc().getFirst().getId();
    }

    @AfterEach
    void clean() {
        products.deleteAll();
        categories.deleteAll();
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    private String body(String slug, String themeJson) {
        return """
                {"categoryId": %d, "templateId": %d, "slug": "%s", "price": 199, "status": "PUBLISHED",
                 "translations": {"ar": {"name": "حذاء"}, "fr": {"name": "Basket"}, "en": {"name": "Runner"}},
                 "features": [], "faqs": []%s}
                """.formatted(categoryId, templateId, slug, themeJson == null ? "" : ", \"theme\": " + themeJson);
    }

    @Test
    void theme_isSaved_andReturnedOnPublicPage() throws Exception {
        mockMvc.perform(post("/api/admin/products").with(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("runner", """
                                {"primaryColor": "#E11D48", "showDescription": true, "showFeatures": false, "showFaq": true}
                                """)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.theme.primaryColor").value("#E11D48"));

        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.theme.primaryColor").value("#E11D48"))
                .andExpect(jsonPath("$.theme.showDescription").value(true))
                .andExpect(jsonPath("$.theme.showFeatures").value(false))
                .andExpect(jsonPath("$.theme.showFaq").value(true));
    }

    @Test
    void noTheme_returnsNull() throws Exception {
        mockMvc.perform(post("/api/admin/products").with(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("plain", null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.theme").value(org.hamcrest.Matchers.nullValue()));
    }

    @Test
    void invalidColour_returns400() throws Exception {
        mockMvc.perform(post("/api/admin/products").with(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("runner", """
                                {"primaryColor": "red; background:url(x)", "showDescription": true, "showFeatures": true, "showFaq": true}
                                """)))
                .andExpect(status().isBadRequest());
    }
}
