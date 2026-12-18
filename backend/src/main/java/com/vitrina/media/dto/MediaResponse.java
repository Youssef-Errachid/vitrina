package com.vitrina.media.dto;

import com.vitrina.media.entity.MediaKind;

public record MediaResponse(Long id, MediaKind type, String url, int position) {
}
