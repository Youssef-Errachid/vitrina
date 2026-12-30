package com.vitrina.media;

import com.jayway.jsonpath.JsonPath;
import com.vitrina.category.entity.Category;
import com.vitrina.category.repository.CategoryRepository;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.media.storage.MediaStorage;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MediaControllerTest {

    @Autowired MockMvc mockMvc;
    @Autowired ProductRepository products;
    @Autowired CategoryRepository categories;
    @Autowired TemplateRepository templates;

    // No real Cloudinary calls in tests.
    @MockitoBean MediaStorage storage;

    private Long productId;

    @BeforeEach
    void setUp() {
        clean();
        Category category = categories.save(new Category("shoes",
                Map.of("ar", "أحذية", "fr", "Chaussures", "en", "Shoes")));
        Product product = new Product(category, templates.findAllByOrderByIdAsc().getFirst(), "runner",
                new BigDecimal("199.00"), null, ProductStatus.PUBLISHED,
                Map.of("ar", new ProductTranslation("حذاء", null),
                        "fr", new ProductTranslation("Basket", null),
                        "en", new ProductTranslation("Runner", null)));
        product.changeShowOnHome(true);
        productId = products.save(product).getId();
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

    private static MockMultipartFile image(String name) {
        return new MockMultipartFile("file", name, "image/jpeg", new byte[]{1, 2, 3});
    }

    private Long upload(String name) throws Exception {
        String response = mockMvc.perform(multipart("/api/admin/products/{id}/media", productId)
                        .file(image(name)).with(admin()))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    @Test
    void upload_image_returns201_andAppendsPosition() throws Exception {
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(image("a.jpg")).with(admin()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("IMAGE"))
                .andExpect(jsonPath("$.position").value(0))
                .andExpect(jsonPath("$.url").value(containsString("vitrina/products/" + productId + "/")));
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(image("b.jpg")).with(admin()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1));
    }

    @Test
    void upload_unsupportedType_returns400() throws Exception {
        MockMultipartFile text = new MockMultipartFile("file", "notes.txt", "text/plain", "hi".getBytes());
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(text).with(admin()))
                .andExpect(status().isBadRequest());
        verify(storage, never()).upload(any(), any(), anyString(), any());
    }

    @Test
    void upload_unknownProduct_returns404() throws Exception {
        mockMvc.perform(multipart("/api/admin/products/{id}/media", 999999).file(image("a.jpg")).with(admin()))
                .andExpect(status().isNotFound());
    }

    @Test
    void upload_withoutToken_returns401() throws Exception {
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(image("a.jpg")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void reorder_changesPositions() throws Exception {
        Long first = upload("a.jpg");
        Long second = upload("b.jpg");
        mockMvc.perform(put("/api/admin/products/{id}/media/order", productId).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\": [%d, %d]}".formatted(second, first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(second.intValue()))
                .andExpect(jsonPath("$[0].position").value(0))
                .andExpect(jsonPath("$[1].id").value(first.intValue()));
    }

    @Test
    void reorder_withMissingId_returns400() throws Exception {
        Long first = upload("a.jpg");
        upload("b.jpg");
        mockMvc.perform(put("/api/admin/products/{id}/media/order", productId).with(admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\": [%d]}".formatted(first)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void delete_removesFile_andRenumbers() throws Exception {
        Long first = upload("a.jpg");
        upload("b.jpg");
        mockMvc.perform(delete("/api/admin/products/{id}/media/{mediaId}", productId, first).with(admin()))
                .andExpect(status().isNoContent());
        verify(storage).delete(anyString(), any(MediaKind.class));
        mockMvc.perform(get("/api/admin/products/{id}", productId).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media", hasSize(1)))
                .andExpect(jsonPath("$.media[0].position").value(0));
    }

    @Test
    void publicProduct_includesMedia_andListShowsFirstImage() throws Exception {
        upload("a.jpg");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media", hasSize(1)))
                .andExpect(jsonPath("$.media[0].type").value("IMAGE"));
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].imageUrl").value(containsString("q_auto,f_auto")));
    }
    @Test
    void upload_fiveImages_ok_sixthRejected_withoutCallingStorage() throws Exception {
        for (int i = 0; i < 5; i++) {
            upload("img" + i + ".jpg");
        }
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(image("six.jpg")).with(admin()))
                .andExpect(status().isBadRequest());
        verify(storage, times(5)).upload(any(), any(), anyString(), any());
        mockMvc.perform(get("/api/admin/products/{id}", productId).with(admin()))
                .andExpect(jsonPath("$.media", hasSize(5)));
    }

    @Test
    void upload_videosDoNotCountAsImages() throws Exception {
        for (int i = 0; i < 5; i++) {
            upload("img" + i + ".jpg");
        }
        MockMultipartFile video = new MockMultipartFile("file", "clip.mp4", "video/mp4", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/admin/products/{id}/media", productId).file(video).with(admin()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("VIDEO"));
    }

    @Test
    void upload_oneImage_isEnough() throws Exception {
        upload("only.jpg");
        mockMvc.perform(get("/api/public/products/runner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.media", hasSize(1)))
                .andExpect(jsonPath("$.media[0].position").value(0));
    }

    @Test
    void replace_keepsPosition_andDeletesOldFile() throws Exception {
        upload("a.jpg");
        Long second = upload("b.jpg");
        String oldUrl = JsonPath.read(mockMvc.perform(get("/api/admin/products/{id}", productId).with(admin()))
                .andReturn().getResponse().getContentAsString(), "$.media[1].url");

        mockMvc.perform(multipart("/api/admin/products/{id}/media/{mediaId}", productId, second)
                        .file(image("better.jpg")).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(second.intValue()))
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.url").value(not(oldUrl)));
        verify(storage).delete(oldUrl, MediaKind.IMAGE);
    }

    @Test
    void replace_whenFiveImages_isAllowed() throws Exception {
        Long first = upload("a.jpg");
        for (int i = 0; i < 4; i++) {
            upload("img" + i + ".jpg");
        }
        mockMvc.perform(multipart("/api/admin/products/{id}/media/{mediaId}", productId, first)
                        .file(image("new-main.jpg")).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(0));
    }

    @Test
    void replace_unknownMedia_returns404() throws Exception {
        mockMvc.perform(multipart("/api/admin/products/{id}/media/{mediaId}", productId, 999999)
                        .file(image("x.jpg")).with(admin()))
                .andExpect(status().isNotFound());
    }
}
