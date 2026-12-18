package com.vitrina.product.mapper;

import com.vitrina.product.dto.*;
import com.vitrina.product.entity.*;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "templateId", source = "template.id")
    @Mapping(target = "templateCode", source = "template.code")
    ProductResponse toResponse(Product product);

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "names", source = "translations")
    ProductSummaryResponse toSummary(Product product);

    Map<String, ProductText> toTexts(Map<String, ProductTranslation> translations);

    ProductText toText(ProductTranslation translation);

    List<FeatureResponse> toFeatures(List<ProductFeature> features);

    FeatureResponse toFeature(ProductFeature feature);

    List<FaqResponse> toFaqs(List<ProductFaq> faqs);

    FaqResponse toFaq(ProductFaq faq);

    Map<String, FaqText> toFaqTexts(Map<String, FaqTranslation> texts);

    FaqText toFaqText(FaqTranslation text);

    // lang -> name only, for list views
    default Map<String, String> toNames(Map<String, ProductTranslation> translations) {
        Map<String, String> names = new HashMap<>();
        translations.forEach((lang, t) -> names.put(lang, t.getName()));
        return names;
    }
}
