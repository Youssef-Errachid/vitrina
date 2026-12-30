package com.vitrina.product;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.media.storage.MediaStorage;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.entity.Template;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Template system: switching templates keeps every piece of product data; reviews and related products.
@SpringBootTest
@AutoConfigureMockMvc
class ProductTemplateTest {

    @Autowired MockMvc mockMvc;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    @MockitoBean MediaStorage storage;

    private Long categoryId;
    private Long marketplaceId;
    private Long editorialId;

    @BeforeEach
    void setUp() {
        clean();
        categoryId = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes"))).getId();
        List<Template> all = templates.findAllByOrderByIdAsc();
        marketplaceId = all.stream().filter(t -> t.getCode().equals("marketplace")).findFirst().orElseThrow().getId();
        editorialId = all.stream().filter(t -> t.getCode().equals("editorial")).findFirst().orElseThrow().getId();
        given(storage.upload(any(), any(), anyString(), any())).willAnswer(inv ->
                "https://res.cloudinary.com/demo/image/upload/q_auto,f_auto/" + inv.getArgument(2) + ".jpg");
    }

    @AfterEach
    void clean() {
        products.deleteAll();
        categories.deleteAll();
    }

    private static RequestPostProcessor admin() {
        return jwt().authorities(new SimpleGrantedAuthority("SCOPE_ADMIN"));
    }

    // extra: trailing JSON fields such as "reviews" or "relatedIds" (with a leading comma), or "".
    private String body(String slug, Long templateId, String status, String extra) {
        return """
                {
                  "categoryId": %d, "templateId": %d, "slug": "%s", "price": 199.00, "oldPrice": 299.00,
                  "status": "%s",
                  "translations": {
                    "ar": {"name": "حذاء", "description": "وصف"},
                    "fr": {"name": "Chaussure", "description": "Description FR"},
                    "en": {"name": "Shoe", "description": "Description EN"}
                  },
                  "features": [{"ar": "مريح", "fr": "Confortable", "en": "Comfortable"}],
                  "faqs": [{"ar": {"question": "س", "answer": "ج"}, "fr": {"question": "Q", "answer": "R"},
                            "en": {"question": "Q", "answer": "A"}}],
                  "theme": {"primaryColor": "#E11D48", "showDescription": true, "showFeatures": true, "showFaq": true,
                            "showReviews": true, "showRelated": false,
                            "options": {"marketplace": {"gallery": "grid"}, "editorial": {"hero": "split"}}}
                  %s
                }
                """.formatted(categoryId, templateId, slug, status, extra);
    }

    private Long create(String slug, Long templateId, String status, String extra) throws Exception {
        String response = mockMvc.perform(post("/api/admin/products").with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body(slug, templateId, status, extra)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    private void uploadImage(Long productId) throws Exception {
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId)
                        .file(new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1, 2, 3}))
                        .with(admin()))
                .andExpect(status().isCreated());
    }

    private static final String REVIEWS = """
            , "reviews": [
                {"author": "Salma", "city": "Rabat", "rating": 5, "body": "Very comfortable"},
                {"author": "Youssef", "rating": 4, "body": "Good value"}
              ]
            """;

    @Test
    void switchingPublishedProduct_keepsAllData() throws Exception {
        Long id = create("runner", marketplaceId, "DRAFT", REVIEWS);
        uploadImage(id);
        uploadImage(id);
        mockMvc.perform(put("/api/admin/products/" + id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body("runner", marketplaceId, "PUBLISHED", REVIEWS)))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/admin/products/{id}/template", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"templateId\": %d}".formatted(editorialId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.templateCode").value("editorial"));

        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.templateCode").value("editorial"))
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.price").value(199.0))
                .andExpect(jsonPath("$.oldPrice").value(299.0))
                .andExpect(jsonPath("$.translations.ar.name").value("حذاء"))
                .andExpect(jsonPath("$.translations.fr.description").value("Description FR"))
                .andExpect(jsonPath("$.features[0].texts.en").value("Comfortable"))
                .andExpect(jsonPath("$.faqs[0].texts.en.answer").value("A"))
                .andExpect(jsonPath("$.media", hasSize(2)))
                .andExpect(jsonPath("$.reviews", hasSize(2)))
                .andExpect(jsonPath("$.reviews[0].author").value("Salma"))
                .andExpect(jsonPath("$.reviews[1].city").doesNotExist())
                .andExpect(jsonPath("$.theme.primaryColor").value("#E11D48"))
                .andExpect(jsonPath("$.theme.showRelated").value(false))
                .andExpect(jsonPath("$.theme.options.marketplace.gallery").value("grid"))
                .andExpect(jsonPath("$.theme.options.editorial.hero").value("split"));

        // and back again
        mockMvc.perform(put("/api/admin/products/{id}/template", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"templateId\": %d}".formatted(marketplaceId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.templateCode").value("marketplace"))
                .andExpect(jsonPath("$.reviews", hasSize(2)))
                .andExpect(jsonPath("$.media", hasSize(2)));
    }

    @Test
    void switchingDraft_works() throws Exception {
        Long id = create("runner", marketplaceId, "DRAFT", "");
        mockMvc.perform(put("/api/admin/products/{id}/template", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"templateId\": %d}".formatted(editorialId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.templateCode").value("editorial"))
                .andExpect(jsonPath("$.translations.en.name").value("Shoe"));
    }

    @Test
    void switchingToUnknownTemplate_returns400_andKeepsTemplate() throws Exception {
        Long id = create("runner", marketplaceId, "DRAFT", "");
        mockMvc.perform(put("/api/admin/products/{id}/template", id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"templateId\": 999999}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/products/{id}", id).with(admin()))
                .andExpect(jsonPath("$.templateCode").value("marketplace"));
    }

    @Test
    void switchingTemplate_withoutToken_returns401() throws Exception {
        Long id = create("runner", marketplaceId, "DRAFT", "");
        mockMvc.perform(put("/api/admin/products/{id}/template", id)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"templateId\": %d}".formatted(editorialId)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void updateWithoutReviewsOrRelated_keepsThem() throws Exception {
        Long other = create("boot", marketplaceId, "PUBLISHED", "");
        Long id = create("runner", marketplaceId, "DRAFT", REVIEWS + ", \"relatedIds\": [" + other + "]");
        // An older client that does not know about reviews/relatedIds switches the template through the full form.
        mockMvc.perform(put("/api/admin/products/" + id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body("runner", editorialId, "DRAFT", "")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.templateCode").value("editorial"))
                .andExpect(jsonPath("$.reviews", hasSize(2)))
                .andExpect(jsonPath("$.relatedIds[0]").value(other.intValue()));
        // An empty list does clear them.
        mockMvc.perform(put("/api/admin/products/" + id).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("runner", editorialId, "DRAFT", ", \"reviews\": [], \"relatedIds\": []")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviews", hasSize(0)))
                .andExpect(jsonPath("$.relatedIds", hasSize(0)));
    }

    @Test
    void invalidReviewRating_returns400() throws Exception {
        mockMvc.perform(post("/api/admin/products").with(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("runner", marketplaceId, "DRAFT",
                                ", \"reviews\": [{\"author\": \"A\", \"rating\": 6, \"body\": \"x\"}]")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void invalidThemeOptionKey_returns400() throws Exception {
        String body = body("runner", marketplaceId, "DRAFT", "")
                .replace("\"marketplace\": {\"gallery\": \"grid\"}", "\"Bad Code!\": {\"gallery\": \"grid\"}");
        mockMvc.perform(post("/api/admin/products").with(admin()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void related_showsOnlyPublished_inChosenOrder() throws Exception {
        Long a = create("a", marketplaceId, "PUBLISHED", "");
        Long draft = create("draft", marketplaceId, "DRAFT", "");
        Long b = create("b", marketplaceId, "PUBLISHED", "");
        create("runner", marketplaceId, "PUBLISHED", ", \"relatedIds\": [%d, %d, %d]".formatted(b, draft, a));

        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.relatedIds", hasSize(3)))
                .andExpect(jsonPath("$.related", hasSize(2)))
                .andExpect(jsonPath("$.related[0].slug").value("b"))
                .andExpect(jsonPath("$.related[1].slug").value("a"));
    }

    @Test
    void related_emptyChoice_showsNone_evenWithSameCategoryPublishedProducts() throws Exception {
        create("a", marketplaceId, "PUBLISHED", "");
        create("hidden", marketplaceId, "DRAFT", "");
        create("runner", marketplaceId, "PUBLISHED", "");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.related", hasSize(0)));
    }

    @Test
    void related_rejectsSelfDuplicatesAndUnknown() throws Exception {
        Long a = create("a", marketplaceId, "PUBLISHED", "");
        Long id = create("runner", marketplaceId, "DRAFT", "");
        for (String ids : List.of("[" + id + "]", "[" + a + ", " + a + "]", "[999999]")) {
            mockMvc.perform(put("/api/admin/products/" + id).with(admin()).contentType(MediaType.APPLICATION_JSON)
                            .content(body("runner", marketplaceId, "DRAFT", ", \"relatedIds\": " + ids)))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    void deletingRelatedProduct_removesTheLink() throws Exception {
        Long a = create("a", marketplaceId, "PUBLISHED", "");
        Long id = create("runner", marketplaceId, "DRAFT", ", \"relatedIds\": [" + a + "]");
        mockMvc.perform(delete("/api/admin/products/" + a).with(admin())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/admin/products/{id}", id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.relatedIds", hasSize(0)));
    }
}
