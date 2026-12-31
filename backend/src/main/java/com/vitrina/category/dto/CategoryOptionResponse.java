package com.vitrina.category.dto;

import java.util.Map;

public record CategoryOptionResponse(Long id, String slug, Map<String, String> names) {
}
