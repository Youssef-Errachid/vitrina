package com.vitrina.media.storage;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CloudinaryStorageTest {

    private static final String ID = "vitrina/products/5/0b8f6a2e-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

    @Test
    void deliveryUrl_addsAutoQualityAndFormat() {
        assertEquals("https://res.cloudinary.com/demo/image/upload/q_auto,f_auto/v17/" + ID + ".jpg",
                CloudinaryStorage.deliveryUrl("https://res.cloudinary.com/demo/image/upload/v17/" + ID + ".jpg"));
    }

    @Test
    void publicIdOf_readsIdBackFromDeliveryUrl() {
        assertEquals(ID, CloudinaryStorage.publicIdOf(
                "https://res.cloudinary.com/demo/video/upload/q_auto,f_auto/v17/" + ID + ".mp4"));
    }

    @Test
    void publicIdOf_rejectsForeignUrl() {
        assertThrows(IllegalArgumentException.class,
                () -> CloudinaryStorage.publicIdOf("https://example.com/cat.jpg"));
    }

    @Test
    void sign_matchesCloudinaryDocsExample() {
        // Example from Cloudinary's "Generating authentication signatures" docs.
        assertEquals("bfd09f95f331f558cbd1320e67aa8d488770583e",
                CloudinaryStorage.sign(Map.of("eager", "w_400,h_300,c_pad|w_260,h_200,c_crop",
                        "public_id", "sample_image", "timestamp", "1315060510"), "abcd"));
    }
}
