package com.vitrina.media.controller;

import com.vitrina.media.dto.MediaOrderRequest;
import com.vitrina.media.dto.MediaResponse;
import com.vitrina.media.service.MediaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

// Public pages get media through the product endpoints.
@RestController
public class MediaController {

    private final MediaService service;

    public MediaController(MediaService service) {
        this.service = service;
    }

    @PostMapping(value = "/api/admin/products/{productId}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MediaResponse upload(@PathVariable Long productId, @RequestParam("file") MultipartFile file) {
        return service.upload(productId, file);
    }

    // Replace the file of one item, keeping its place in the gallery (POST: multipart on every server).
    @PostMapping(value = "/api/admin/products/{productId}/media/{mediaId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MediaResponse replace(@PathVariable Long productId, @PathVariable Long mediaId,
                                 @RequestParam("file") MultipartFile file) {
        return service.replace(productId, mediaId, file);
    }

    @PutMapping("/api/admin/products/{productId}/media/order")
    public List<MediaResponse> reorder(@PathVariable Long productId, @Valid @RequestBody MediaOrderRequest request) {
        return service.reorder(productId, request.ids());
    }

    @DeleteMapping("/api/admin/products/{productId}/media/{mediaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long productId, @PathVariable Long mediaId) {
        service.delete(productId, mediaId);
    }
}

