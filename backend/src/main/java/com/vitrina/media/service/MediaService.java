package com.vitrina.media.service;

import com.vitrina.cache.ProductCache;
import com.vitrina.media.dto.MediaResponse;
import com.vitrina.media.entity.Media;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.media.mapper.MediaMapper;
import com.vitrina.media.storage.MediaStorage;
import com.vitrina.product.entity.Product;
import com.vitrina.product.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class MediaService {

    private static final Logger log = LoggerFactory.getLogger(MediaService.class);

    private static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Set<String> VIDEO_TYPES = Set.of("video/mp4", "video/webm", "video/quicktime");
    private static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024; // Cloudinary free plan limit
    private static final long MAX_VIDEO_BYTES = 50L * 1024 * 1024;
    // Image 1 is the main image, images 2-5 the gallery (videos are not counted). Same limit in MediaManager.jsx.
    public static final int MAX_IMAGES = 5;

    private final ProductRepository products;
    private final MediaStorage storage;
    private final MediaMapper mapper;
    private final ProductCache cache;

    public MediaService(ProductRepository products, MediaStorage storage, MediaMapper mapper, ProductCache cache) {
        this.products = products;
        this.storage = storage;
        this.mapper = mapper;
        this.cache = cache;
    }

    @Transactional
    public MediaResponse upload(Long productId, MultipartFile file) {
        Product product = getProduct(productId);
        MediaKind kind = kindOf(file);
        if (kind == MediaKind.IMAGE && imageCount(product) >= MAX_IMAGES) {
            throw tooManyImages();
        }
        String publicId = "vitrina/products/" + productId + "/" + UUID.randomUUID();
        String url = storage.upload(readBytes(file), file.getOriginalFilename(), publicId, kind);
        try {
            Media media = product.addMedia(kind, url);
            products.flush(); // assigns the id
            cache.evictAfterCommit();
            return mapper.toResponse(media);
        } catch (RuntimeException e) {
            deleteQuietly(url, kind); // don't leave an orphan file in Cloudinary
            throw e;
        }
    }

    // Swaps the file of one media item, keeping its position (e.g. a better main image).
    @Transactional
    public MediaResponse replace(Long productId, Long mediaId, MultipartFile file) {
        Product product = getProduct(productId);
        Media media = findMedia(product, mediaId);
        MediaKind kind = kindOf(file);
        if (kind == MediaKind.IMAGE && media.getType() != MediaKind.IMAGE && imageCount(product) >= MAX_IMAGES) {
            throw tooManyImages();
        }
        String oldUrl = media.getUrl();
        MediaKind oldKind = media.getType();
        String publicId = "vitrina/products/" + productId + "/" + UUID.randomUUID();
        String url = storage.upload(readBytes(file), file.getOriginalFilename(), publicId, kind);
        try {
            media.replaceFile(kind, url);
            products.flush();
        } catch (RuntimeException e) {
            deleteQuietly(url, kind);
            throw e;
        }
        cache.evictAfterCommit();
        deleteQuietly(oldUrl, oldKind); // the row already points to the new file
        return mapper.toResponse(media);
    }

    @Transactional
    public List<MediaResponse> reorder(Long productId, List<Long> ids) {
        Product product = getProduct(productId);
        List<Media> media = product.getMedia();
        Set<Long> currentIds = media.stream().map(Media::getId).collect(Collectors.toSet());
        if (ids.size() != media.size() || !new HashSet<>(ids).equals(currentIds)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ids must list every media of the product exactly once");
        }
        Map<Long, Media> byId = media.stream().collect(Collectors.toMap(Media::getId, Function.identity()));
        for (int i = 0; i < ids.size(); i++) {
            byId.get(ids.get(i)).moveTo(i);
        }
        cache.evictAfterCommit();
        return media.stream()
                .sorted(Comparator.comparingInt(Media::getPosition))
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional
    public void delete(Long productId, Long mediaId) {
        Product product = getProduct(productId);
        Media media = findMedia(product, mediaId);
        storage.delete(media.getUrl(), media.getType());
        product.getMedia().remove(media); // orphanRemoval deletes the row
        for (int i = 0; i < product.getMedia().size(); i++) {
            product.getMedia().get(i).moveTo(i);
        }
        cache.evictAfterCommit();
    }

    // Used after a product is deleted; a failure here must not undo the delete.
    public void deleteQuietly(String url, MediaKind kind) {
        try {
            storage.delete(url, kind);
        } catch (RuntimeException e) {
            log.warn("Could not delete media file {}: {}", url, e.getMessage());
        }
    }

    private static long imageCount(Product product) {
        return product.getMedia().stream().filter(m -> m.getType() == MediaKind.IMAGE).count();
    }

    private static ResponseStatusException tooManyImages() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "A product can have at most " + MAX_IMAGES + " images. Remove or replace one first.");
    }

    private static Media findMedia(Product product, Long mediaId) {
        return product.getMedia().stream()
                .filter(m -> m.getId().equals(mediaId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found"));
    }

    private Product getProduct(Long id) {
        return products.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private MediaKind kindOf(MultipartFile file) {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (IMAGE_TYPES.contains(contentType)) {
            checkSize(file, MAX_IMAGE_BYTES, "Images");
            return MediaKind.IMAGE;
        }
        if (VIDEO_TYPES.contains(contentType)) {
            checkSize(file, MAX_VIDEO_BYTES, "Videos");
            return MediaKind.VIDEO;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPEG, PNG, WebP images and MP4, WebM, MOV videos are allowed");
    }

    private void checkSize(MultipartFile file, long max, String label) {
        if (file.getSize() > max) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " must be at most " + max / (1024 * 1024) + " MB");
        }
    }

    private byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the file");
        }
    }
}

