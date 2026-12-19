package com.vitrina.product.dto;

public record ReviewResponse(Long id, int position, String author, String city, int rating, String body) {
}
