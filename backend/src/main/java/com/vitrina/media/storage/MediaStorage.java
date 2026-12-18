package com.vitrina.media.storage;

import com.vitrina.media.entity.MediaKind;

// Where media files are kept. Replaced by a mock in tests.
public interface MediaStorage {

    // Stores the file under publicId and returns the URL to save in the database.
    String upload(byte[] content, String filename, String publicId, MediaKind kind);

    // Removes the file behind a URL returned by upload().
    void delete(String url, MediaKind kind);
}
