package com.vitrina.stats.dto;

import java.time.LocalDate;
import java.util.List;

public record StatsResponse(
        LocalDate from,
        LocalDate to,
        long visits,
        long orders,
        Double conversionRate,
        List<ProductStats> products) {
}
