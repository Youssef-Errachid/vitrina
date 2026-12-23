package com.vitrina.web;

import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import com.vitrina.template.repository.TemplateRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Map;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class PageControllerTest {

    private static final String IMAGE =
            "https://res.cloudinary.com/demo/image/upload/q_auto,f_auto/v1/vitrina/products/1/0b8f6a2e-1c3d-4e5f-8a9b-0c1d2e3f4a5b.jpg";

    @Autowired MockMvc mockMvc;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    @BeforeEach
    void setUp() {
        clean();
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        products.save(product(category, "runner", ProductStatus.PUBLISHED, "Basket \"Runner\" <confort>"));
        products.save(product(category, "hidden", ProductStatus.DRAFT, "Brouillon"));
    }

    @AfterEach
    void clean() {
        products.deleteAll();
        categories.deleteAll();
    }

    private Product product(Category category, String slug, ProductStatus status, String frName) {
        Product product = new Product(category, templates.findAllByOrderByIdAsc().getFirst(), slug,
                new BigDecimal("199.00"), null, status,
                Map.of("ar", new ProductTranslation("حذاء مريح", "حذاء خفيف"),
                        "fr", new ProductTranslation(frName, "Une basket légère\net confortable."),
                        "en", new ProductTranslation("Comfort runner", null)));
        product.addMedia(MediaKind.IMAGE, IMAGE);
        return product;
    }

    @Test
    void productPage_hasShareTags_withoutLogin() throws Exception {
        mockMvc.perform(get("/p/runner"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                .andExpect(content().string(allOf(
                        containsString("<div id=\"root\"></div>"),
                        containsString("property=\"og:type\" content=\"product\""),
                        containsString("property=\"og:image\" content=\"https://res.cloudinary.com/demo/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/"),
                        containsString("property=\"product:price:amount\" content=\"199.00\""),
                        containsString("property=\"og:locale\" content=\"fr_MA\""),
                        containsString("199.00 DH · Paiement à la livraison · Une basket légère et confortable."))));
    }

    @Test
    void productPage_escapesProductText() throws Exception {
        mockMvc.perform(get("/p/runner"))
                .andExpect(content().string(allOf(
                        containsString("<title>Basket &quot;Runner&quot; &lt;confort&gt; · Vitrina</title>"),
                        not(containsString("<confort>")))));
    }

    @Test
    void productPage_usesLangParameter() throws Exception {
        mockMvc.perform(get("/p/runner").param("lang", "ar"))
                .andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("content=\"حذاء مريح — 199.00 درهم\""),
                        containsString("content=\"ar_MA\""),
                        containsString("/p/runner?lang=ar"))));
    }

    @Test
    void draftProduct_returns404_withoutTags() throws Exception {
        mockMvc.perform(get("/p/hidden"))
                .andExpect(status().isNotFound())
                .andExpect(content().string(allOf(
                        containsString("<div id=\"root\"></div>"),
                        not(containsString("og:title")))));
    }

    @Test
    void shopPage_returnsTheApp_withoutLogin() throws Exception {
        mockMvc.perform(get("/shop"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                .andExpect(content().string(containsString("<div id=\"root\"></div>")));
        mockMvc.perform(get("/shop").param("q", "runner").param("categoryId", "1"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<div id=\"root\"></div>")));
    }

    @Test
    void adminPages_returnTheApp_butAdminApiStaysProtected() throws Exception {
        mockMvc.perform(get("/admin/products/5"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<div id=\"root\"></div>")));
        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isUnauthorized());
    }
}
