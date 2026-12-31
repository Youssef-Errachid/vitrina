package com.vitrina.order.dto;

import jakarta.validation.constraints.Size;

// Only customer details and internal note are editable; absent (null) fields stay unchanged.
public record OrderUpdateRequest(
        @Size(max = 150) String customerName,
        String phone,
        @Size(max = 100) String city,
        @Size(max = 500) String address,
        @Size(max = 1000) String note) {
}
