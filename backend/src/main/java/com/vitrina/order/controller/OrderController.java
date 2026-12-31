package com.vitrina.order.controller;

import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.dto.OrderStatusRequest;
import com.vitrina.order.dto.OrderUpdateRequest;
import com.vitrina.order.dto.PublicOrderResponse;
import com.vitrina.order.entity.OrderStatus;
import com.vitrina.order.service.OrderClientInfo;
import com.vitrina.order.service.OrderService;
import com.vitrina.web.dto.PageResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

@RestController
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    // No account needed; limited per client IP.
    @PostMapping("/api/public/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public PublicOrderResponse create(@Valid @RequestBody OrderRequest request, HttpServletRequest http) {
        OrderClientInfo client = new OrderClientInfo(
                http.getRemoteAddr(),
                http.getHeader("User-Agent"),
                http.getScheme(),
                http.getServerName(),
                http.getServerPort());
        return PublicOrderResponse.from(service.create(request, client));
    }

    // Optional status and search filters, paginated, newest first by default.
    @GetMapping("/api/admin/orders")
    public PageResponse<OrderResponse> list(@RequestParam(required = false) OrderStatus status,
                                            @RequestParam(required = false) String q,
                                            @RequestParam(defaultValue = "createdAt") String sort,
                                            @RequestParam(defaultValue = "desc") String dir,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return service.findPage(status, q, sort, dir, page, size);
    }

    @GetMapping("/api/admin/orders/export.csv")
    public ResponseEntity<byte[]> exportCsv(@RequestParam(required = false) OrderStatus status,
                                            @RequestParam(required = false) String q,
                                            @RequestParam(defaultValue = "createdAt") String sort,
                                            @RequestParam(defaultValue = "desc") String dir) {
        byte[] body = service.exportCsv(status, q, sort, dir);
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"orders.csv\"")
                .body(body);
    }

    @GetMapping("/api/admin/orders/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PatchMapping("/api/admin/orders/{id}")
    public OrderResponse update(@PathVariable Long id, @Valid @RequestBody OrderUpdateRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/api/admin/orders/{id}/status")
    public OrderResponse changeStatus(@PathVariable Long id, @Valid @RequestBody OrderStatusRequest request) {
        return service.changeStatus(id, request.status());
    }
}
