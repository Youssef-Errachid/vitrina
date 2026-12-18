package com.vitrina.order.mapper;

import com.vitrina.order.dto.OrderItemResponse;
import com.vitrina.order.dto.OrderResponse;
import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderItem;
import com.vitrina.product.entity.ProductTranslation;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    OrderResponse toResponse(CustomerOrder order);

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
}
