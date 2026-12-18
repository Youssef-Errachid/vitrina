package com.vitrina.order.service;

import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderStatus;
import com.vitrina.order.mapper.OrderMapper;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final ProductRepository products;
    private final OrderRateLimiter rateLimiter;
    private final OrderMapper mapper;

    public OrderService(OrderRepository orders, ProductRepository products,
                        OrderRateLimiter rateLimiter, OrderMapper mapper) {
        this.orders = orders;
        this.products = products;
        this.rateLimiter = rateLimiter;
        this.mapper = mapper;
    }

    // Public: a customer orders one product (cash on delivery).
    @Transactional
    public OrderResponse create(OrderRequest request, String clientKey) {
        if (!rateLimiter.tryAcquire(clientKey)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many orders, please try again later");
        }
        Product product = products.findById(request.productId())
                .filter(p -> p.getStatus() == ProductStatus.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
        CustomerOrder order = new CustomerOrder(
                request.customerName().trim(),
                normalizePhone(request.phone()),
                request.city().trim(),
                request.address().trim());
        order.addItem(product, request.quantity(), product.getPrice());
        return mapper.toResponse(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> findAll(OrderStatus status) {
        List<CustomerOrder> found = status == null
                ? orders.findAllByOrderByCreatedAtDescIdDesc()
                : orders.findByStatusOrderByCreatedAtDescIdDesc(status);
        return found.stream().map(mapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse findById(Long id) {
        return mapper.toResponse(getOrThrow(id));
    }

    @Transactional
    public OrderResponse changeStatus(Long id, OrderStatus next) {
        CustomerOrder order = getOrThrow(id);
        if (!order.getStatus().canMoveTo(next)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot change status from " + order.getStatus() + " to " + next);
        }
        order.changeStatus(next);
        return mapper.toResponse(order);
    }

    private CustomerOrder getOrThrow(Long id) {
        return orders.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    // Keeps the leading + and digits only, ready for a wa.me link.
    private static String normalizePhone(String phone) {
        String trimmed = phone.trim();
        String digits = trimmed.replaceAll("[^0-9]", "");
        return trimmed.startsWith("+") ? "+" + digits : digits;
    }
}
