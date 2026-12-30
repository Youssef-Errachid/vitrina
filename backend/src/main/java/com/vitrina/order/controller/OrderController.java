package com.vitrina.order.controller;

import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.dto.PublicOrderResponse;
import com.vitrina.order.dto.OrderStatusRequest;
import com.vitrina.order.entity.OrderStatus;
import com.vitrina.order.service.OrderClientInfo;
import com.vitrina.order.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    // Optional ?status=NEW filter, newest first
    @GetMapping("/api/admin/orders")
    public List<OrderResponse> list(@RequestParam(required = false) OrderStatus status) {
        return service.findAll(status);
    }

    @GetMapping("/api/admin/orders/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return service.findById(id);
    }

    @PatchMapping("/api/admin/orders/{id}/status")
    public OrderResponse changeStatus(@PathVariable Long id, @Valid @RequestBody OrderStatusRequest request) {
        return service.changeStatus(id, request.status());
    }
}
