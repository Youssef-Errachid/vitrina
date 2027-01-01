package com.vitrina.order.service;

import com.vitrina.order.OrderPlacedEvent;
import com.vitrina.order.dto.OrderRequest;
import com.vitrina.order.dto.OrderRequest.AttributionRequest;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.dto.OrderUpdateRequest;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderItem;
import com.vitrina.order.entity.OrderStatus;
import com.vitrina.order.mapper.OrderMapper;
import com.vitrina.order.notification.OrderNotificationEvent;
import com.vitrina.order.phone.MoroccanPhone;
import com.vitrina.order.repository.OrderItemRepository;
import com.vitrina.order.repository.OrderRepository;
import com.vitrina.order.tracking.OrderSavedEvent;
import com.vitrina.web.AdminListSupport;
import com.vitrina.web.dto.PageResponse;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.JpaSort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class OrderService {

    // createdAt is stored/read in UTC; the CSV shows the same UTC timestamp as the database.
    private static final DateTimeFormatter CSV_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final ProductRepository products;
    private final OrderRateLimiter rateLimiter;
    private final PhoneOrderRateLimiter phoneRateLimiter;
    private final OrderMapper mapper;
    private final ApplicationEventPublisher publisher;

    public OrderService(OrderRepository orders, OrderItemRepository orderItems, ProductRepository products,
                        OrderRateLimiter rateLimiter, PhoneOrderRateLimiter phoneRateLimiter,
                        OrderMapper mapper, ApplicationEventPublisher publisher) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.products = products;
        this.rateLimiter = rateLimiter;
        this.phoneRateLimiter = phoneRateLimiter;
        this.mapper = mapper;
        this.publisher = publisher;
    }

    // Public: a customer orders one product (cash on delivery).
    private static final Set<String> LANGS = Set.of("ar", "fr", "en");

    @Transactional
    public OrderResponse create(OrderRequest request, OrderClientInfo client) {
        // Validate the phone before touching any rate-limit counter: an invalid phone costs no attempt.
        String phone = MoroccanPhone.normalize(request.phone())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid phone number"));
        String clientKey = client.clientIp() == null ? "" : client.clientIp();
        if (!rateLimiter.tryAcquire(clientKey)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many orders, please try again later");
        }
        if (!phoneRateLimiter.tryAcquire(phone)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many orders, please try again later");
        }
        Product product = products.findById(request.productId())
                .filter(p -> p.getStatus() == ProductStatus.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
        CustomerOrder order = new CustomerOrder(
                request.customerName().trim(),
                phone,
                request.city().trim(),
                clean(request.address(), 500),
                cleanLang(request.lang()));
        Long duplicateOf = orders.findDuplicateCandidates(
                        phone, product.getId(), OrderStatus.CANCELLED,
                        LocalDateTime.now(ZoneOffset.UTC).minusHours(24), PageRequest.of(0, 1))
                .stream().findFirst().map(CustomerOrder::getId).orElse(null);
        order.markDuplicateOf(duplicateOf);
        AttributionRequest attribution = request.attribution();
        String fbclid = cleanOrDrop(attribution == null ? null : attribution.fbclid(), 500);
        String utmCampaign = clean(attribution == null ? null : attribution.utmCampaign(), 255);
        order.addAttribution(
                clean(attribution == null ? null : attribution.utmSource(), 255),
                clean(attribution == null ? null : attribution.utmMedium(), 255),
                utmCampaign,
                clean(attribution == null ? null : attribution.utmContent(), 255),
                clean(attribution == null ? null : attribution.utmTerm(), 255),
                fbclid);
        order.addItem(product, request.quantity(), product.getPrice());
        CustomerOrder saved = orders.save(order);
        OrderSavedEvent tracking = new OrderSavedEvent(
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
                clean(client.userAgent(), 500));
        OrderNotificationEvent notification = new OrderNotificationEvent(
                saved.getId(),
                product.getTranslations().entrySet().stream()
                        .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().getName())),
                request.quantity(),
                saved.getTotal(),
                saved.getCity(),
                utmCampaign,
                duplicateOf);
        publisher.publishEvent(new OrderPlacedEvent(tracking, notification));
        return mapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> findPage(OrderStatus status, String q, String sort, String dir,
                                                int page, int size) {
        int safePage = AdminListSupport.page(page);
        int safeSize = AdminListSupport.size(size);
        Sort sortOrder = sort(sort, dir);
        SearchTerms terms = searchTerms(q);
        Page<CustomerOrder> found = orders.search(status, terms.hasQuery(), terms.nameTerm(),
                terms.idValue(), terms.phoneTerm(), PageRequest.of(safePage, safeSize, sortOrder));
        Map<Long, List<OrderItem>> items = itemsByOrder(found.getContent());
        List<OrderResponse> rows = found.getContent().stream()
                .map(order -> mapper.toResponseWithItems(order,
                        items.getOrDefault(order.getId(), List.of())))
                .toList();
        return PageResponse.of(rows, found.getNumber(), found.getSize(), found.getTotalElements());
    }

    private static Sort sort(String sort, String dir) {
        String direction = AdminListSupport.dir(dir, "desc");
        String key = sort == null ? "createdAt" : sort;
        String expression = switch (key) {
            case "createdAt" -> "o.createdAt";
            case "customerName" -> "lower(o.customerName)";
            case "city" -> "lower(o.city)";
            case "status" -> "o.status";
            default -> throw AdminListSupport.badRequest("Unknown sort");
        };
        Sort.Direction d = Sort.Direction.fromString(direction);
        return JpaSort.unsafe(d, expression).and(JpaSort.unsafe(d, "o.id"));
    }

    @Transactional(readOnly = true)
    public OrderResponse findById(Long id) {
        return mapper.toResponse(getOrThrow(id));
    }

    @Transactional
    public OrderResponse update(Long id, OrderUpdateRequest request) {
        CustomerOrder order = getOrThrow(id);
        String customerName = order.getCustomerName();
        if (request.customerName() != null) {
            String value = request.customerName().trim();
            if (value.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer name is required");
            }
            if (value.length() > 150) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer name is too long");
            }
            customerName = value;
        }
        String phone = order.getPhone();
        if (request.phone() != null) {
            phone = MoroccanPhone.normalize(request.phone())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid phone number"));
        }
        String city = order.getCity();
        if (request.city() != null) {
            String value = request.city().trim();
            if (value.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "City is required");
            }
            if (value.length() > 100) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "City is too long");
            }
            city = value;
        }
        String address = order.getAddress();
        if (request.address() != null) {
            String value = request.address().trim();
            if (value.length() > 500) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Address is too long");
            }
            address = value.isEmpty() ? null : value;
        }
        String note = order.getNote();
        if (request.note() != null) {
            String value = request.note().trim();
            if (value.length() > 1000) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Note is too long");
            }
            note = value.isEmpty() ? null : value;
        }
        order.changeDetails(customerName, phone, city, address, note);
        return mapper.toResponse(order);
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(OrderStatus status, String q, String sort, String dir) {
        Sort sortOrder = sort(sort, dir);
        SearchTerms terms = searchTerms(q);
        List<CustomerOrder> found = orders.searchAll(status, terms.hasQuery(), terms.nameTerm(),
                terms.idValue(), terms.phoneTerm(), sortOrder);
        Map<Long, List<OrderItem>> items = itemsByOrder(found);
        StringBuilder csv = new StringBuilder("\uFEFF");
        csv.append("id,date,status,customer,phone,city,address,product,quantity,total,source,campaign,note\n");
        for (CustomerOrder order : found) {
            List<OrderItem> orderItems = items.getOrDefault(order.getId(), List.of());
            String product = orderItems.stream()
                    .map(item -> localizedProductName(item, order.getLang()))
                    .collect(Collectors.joining("; "));
            String quantity = orderItems.stream()
                    .map(item -> String.valueOf(item.getQuantity()))
                    .collect(Collectors.joining("; "));
            BigDecimal total = orderItems.stream()
                    .map(OrderItem::getLineTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            String line = String.join(",",
                    csvCell(String.valueOf(order.getId())),
                    csvCell(order.getCreatedAt().format(CSV_DATE_FORMAT)),
                    csvCell(order.getStatus().name()),
                    csvCell(order.getCustomerName()),
                    csvCell(csvPhone(order.getPhone())),
                    csvCell(order.getCity()),
                    csvCell(order.getAddress()),
                    csvCell(product),
                    csvCell(quantity),
                    csvCell(total.toPlainString()),
                    csvCell(order.getUtmSource()),
                    csvCell(order.getUtmCampaign()),
                    csvCell(order.getNote()));
            csv.append(line).append("\n");
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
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

    private Map<Long, List<OrderItem>> itemsByOrder(List<CustomerOrder> orderList) {
        List<Long> ids = orderList.stream().map(CustomerOrder::getId).toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return orderItems.findAllByOrderIdsWithProduct(ids).stream()
                .collect(Collectors.groupingBy(item -> item.getOrder().getId(),
                        LinkedHashMap::new, Collectors.toList()));
    }

    private static String localizedProductName(OrderItem item, String lang) {
        Map<String, ProductTranslation> translations = item.getProduct().getTranslations();
        String preferred = lang == null ? "fr" : lang;
        ProductTranslation translation = translations.get(preferred);
        if (translation == null) {
            translation = translations.get("fr");
        }
        if (translation == null) {
            translation = translations.get("en");
        }
        if (translation == null) {
            translation = translations.get("ar");
        }
        if (translation == null && !translations.isEmpty()) {
            translation = translations.values().iterator().next();
        }
        return translation == null ? "" : translation.getName();
    }

    private static String csvPhone(String phone) {
        return MoroccanPhone.normalize(phone)
                .map(value -> {
                    String local = "0" + value.substring(4);
                    return local.substring(0, 2) + " " + local.substring(2, 4) + " "
                            + local.substring(4, 6) + " " + local.substring(6, 8) + " "
                            + local.substring(8, 10);
                })
                .orElse(phone == null ? "" : phone);
    }

    private static String csvCell(String value) {
        String text = value == null ? "" : value;
        if (!text.isEmpty()) {
            char first = text.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@'
                    || first == '\t' || first == '\r' || first == '\n') {
                text = "'" + text;
            }
        }
        return "\"" + text.replace("\"", "\"\"") + "\"";
    }

    private record SearchTerms(boolean hasQuery, String nameTerm, Long idValue, String phoneTerm) {
    }

    private static SearchTerms searchTerms(String q) {
        String raw = q == null ? "" : q.trim();
        if (raw.isEmpty()) {
            return new SearchTerms(false, "", null, "");
        }
        Long id = null;
        String idText = raw.startsWith("#") ? raw.substring(1) : raw;
        if (!idText.isEmpty() && idText.length() <= 18 && idText.chars().allMatch(Character::isDigit)) {
            try {
                id = Long.parseLong(idText);
            } catch (NumberFormatException ignored) {
                // Not an order id.
            }
        }
        return new SearchTerms(true, raw.toLowerCase(Locale.ROOT), id, MoroccanPhone.searchTerm(raw));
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

    // Only ar/fr/en are stored; any other optional value becomes null and never rejects the order.
    private static String cleanLang(String lang) {
        if (lang == null) {
            return null;
        }
        String value = lang.trim().toLowerCase(Locale.ROOT);
        return LANGS.contains(value) ? value : null;
    }
}
