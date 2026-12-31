package com.vitrina.order.mapper;

import com.vitrina.order.dto.AttributionResponse;
import com.vitrina.order.dto.OrderItemResponse;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderItem;
import com.vitrina.product.entity.ProductTranslation;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    @Mapping(target = "attribution", source = ".")
    OrderResponse toResponse(CustomerOrder order);

    // Used by the paginated list: items are loaded separately to avoid N+1 queries.
    default OrderResponse toResponseWithItems(CustomerOrder order, List<OrderItem> items) {
        BigDecimal total = items.stream()
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new OrderResponse(
                order.getId(),
                order.getCustomerName(),
                order.getPhone(),
                order.getCity(),
                order.getAddress(),
                order.getStatus(),
                order.getCreatedAt(),
                toItems(items),
                total,
                toAttribution(order),
                order.getLang(),
                order.getNote(),
                order.getDuplicateOfOrderId());
    }

    List<OrderItemResponse> toItems(List<OrderItem> items);

    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "productSlug", source = "product.slug")
    @Mapping(target = "productNames", source = "product.translations")
    OrderItemResponse toItem(OrderItem item);

    default Map<String, String> toNames(Map<String, ProductTranslation> translations) {
        Map<String, String> names = new HashMap<>();
        translations.forEach((lang, t) -> names.put(lang, t.getName()));
        return names;
    }

    default AttributionResponse toAttribution(CustomerOrder order) {
        if (order.getUtmSource() == null && order.getUtmMedium() == null && order.getUtmCampaign() == null
                && order.getUtmContent() == null && order.getUtmTerm() == null && order.getFbclid() == null) {
            return null;
        }
        return new AttributionResponse(order.getUtmSource(), order.getUtmMedium(), order.getUtmCampaign(),
                order.getUtmContent(), order.getUtmTerm(), order.getFbclid());
    }
}
