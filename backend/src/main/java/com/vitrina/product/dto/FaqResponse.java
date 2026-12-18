package com.vitrina.product.dto;

import java.util.Map;

public record FaqResponse(Long id, int position, Map<String, FaqText> texts) {
}
