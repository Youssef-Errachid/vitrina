package com.vitrina.category.dto;

import java.util.Map;

public record CategoryResponse(Long id, String slug, Map<String, String> names, long productCount) {
}
