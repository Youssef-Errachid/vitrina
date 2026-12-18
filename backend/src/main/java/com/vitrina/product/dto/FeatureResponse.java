package com.vitrina.product.dto;

import java.util.Map;

public record FeatureResponse(Long id, int position, Map<String, String> texts) {
}
