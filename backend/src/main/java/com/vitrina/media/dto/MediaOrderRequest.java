package com.vitrina.media.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

// All media ids of the product, in the new order.
public record MediaOrderRequest(@NotNull List<@NotNull Long> ids) {
}
