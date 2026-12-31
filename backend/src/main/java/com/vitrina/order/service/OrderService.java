package com.vitrina.order.service;

import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.dto.OrderRequest.AttributionRequest;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderStatus;
import com.vitrina.order.mapper.OrderMapper;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.tracking.OrderSavedEvent;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.repository.ProductRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final ProductRepository products;
    private final OrderRateLimiter rateLimiter;
    private final PhoneOrderRateLimiter phoneRateLimiter;
    private final OrderMapper mapper;
    private final ApplicationEventPublisher publisher;

    public OrderService(OrderRepository orders, ProductRepository products,
                        OrderRateLimiter rateLimiter, PhoneOrderRateLimiter phoneRateLimiter,
                        OrderMapper mapper, ApplicationEventPublisher publisher) {
        this.orders = orders;
        this.products = products;
        this.rateLimiter = rateLimiter;
        this.phoneRateLimiter = phoneRateLimiter;
        this.mapper = mapper;
        this.publisher = publisher;
    }

    // Public: a customer orders one product (cash on delivery).
    @Transactional
    public OrderResponse create(OrderRequest request, OrderClientInfo client) {
        String clientKey = client.clientIp() == null ? "" : client.clientIp();
        if (!rateLimiter.tryAcquire(clientKey)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many orders, please try again later");
        }
        String phoneKey = normalizePhoneKey(request.phone());
        if (!phoneRateLimiter.tryAcquire(phoneKey)) {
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
        AttributionRequest attribution = request.attribution();
        String fbclid = cleanOrDrop(attribution == null ? null : attribution.fbclid(), 500);
        order.addAttribution(
                clean(attribution == null ? null : attribution.utmSource(), 255),
                clean(attribution == null ? null : attribution.utmMedium(), 255),
                clean(attribution == null ? null : attribution.utmCampaign(), 255),
                clean(attribution == null ? null : attribution.utmContent(), 255),
                clean(attribution == null ? null : attribution.utmTerm(), 255),
                fbclid);
        order.addItem(product, request.quantity(), product.getPrice());
        CustomerOrder saved = orders.save(order);
        publisher.publishEvent(new OrderSavedEvent(
                saved.getId(),
                product.getId(),
                saved.getTotal(),
                saved.getPhone(),
                saved.getCity(),
                clean(request.eventId(), 100),
                Boolean.TRUE.equals(request.consent()),
                cleanOrDrop(request.fbp(), 255),
                cleanOrDrop(request.fbc(), 1000),
                resolveEventSourceUrl(clean(request.pageUrl(), 2048), product.getSlug(), client),
                fbclid,
                clean(client.clientIp(), 64),
                clean(client.userAgent(), 500)));
        return mapper.toResponse(saved);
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

    // Trim, blank -> null, and truncate to the column length; tracking values never reject an order.
    private static String clean(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }

    // Click identifiers must never be truncated (a cut click ID is corrupted): drop oversized values.
    private static String cleanOrDrop(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty() || trimmed.length() > maxLength) {
            return null;
        }
        return trimmed;
    }

    // Accept the client page URL only when its host is this request's host;
    // otherwise build the canonical product URL from the slug.
    private static String resolveEventSourceUrl(String pageUrl, String slug, OrderClientInfo client) {
        if (pageUrl != null) {
            try {
                URI uri = URI.create(pageUrl);
                String scheme = uri.getScheme();
                String host = uri.getHost();
                if (scheme != null
                        && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                        && host != null
                        && client.serverName() != null
                        && host.equalsIgnoreCase(client.serverName())) {
                    return pageUrl;
                }
            } catch (IllegalArgumentException ignored) {
                // fall back to the canonical product URL
            }
        }
        String scheme = client.scheme() == null || client.scheme().isBlank() ? "http" : client.scheme();
        String host = client.serverName() == null || client.serverName().isBlank() ? "localhost" : client.serverName();
        boolean defaultPort = ("http".equalsIgnoreCase(scheme) && client.serverPort() == 80)
                || ("https".equalsIgnoreCase(scheme) && client.serverPort() == 443);
        String port = client.serverPort() > 0 && !defaultPort ? ":" + client.serverPort() : "";
        return scheme + "://" + host + port + "/p/" + slug;
    }

    // Keeps the leading + and digits only, ready for a wa.me link.
    private static String normalizePhone(String phone) {
        String trimmed = phone.trim();
        String digits = trimmed.replaceAll("[^0-9]", "");
        return trimmed.startsWith("+") ? "+" + digits : digits;
    }

    // Rate-limit key: Moroccan local 05/06/07 numbers and +212/00212 forms map to the same value.
    private static String normalizePhoneKey(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("00")) {
            digits = digits.substring(2);
        }
        if (digits.length() == 10 && (digits.startsWith("05") || digits.startsWith("06") || digits.startsWith("07"))) {
            digits = "212" + digits.substring(1);
        }
        return digits;
    }
}
