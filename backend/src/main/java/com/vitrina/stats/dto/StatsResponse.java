package com.vitrina.stats.dto;

import com.vitrina.web.dto.PageResponse;

import java.time.LocalDate;

public record StatsResponse(
        LocalDate from,
        LocalDate to,
        long visits,
        long orders,
        Double conversionRate,
        PageResponse<ProductStats> products) {
}
