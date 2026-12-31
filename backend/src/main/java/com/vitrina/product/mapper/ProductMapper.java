package com.vitrina.product.mapper;

import com.vitrina.media.dto.MediaResponse;
import com.vitrina.media.entity.Media;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.media.mapper.MediaMapper;
import com.vitrina.product.dto.*;
import com.vitrina.product.entity.*;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Mapper(componentModel = "spring", uses = MediaMapper.class)
public interface ProductMapper {

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "categoryNames", source = "category.names")
    @Mapping(target = "templateId", source = "template.id")
    @Mapping(target = "templateCode", source = "template.code")
    @Mapping(target = "theme", source = "themeConfig", qualifiedByName = "readTheme")
    @Mapping(target = "relatedIds", source = "relatedLinks", qualifiedByName = "relatedIds")
    @Mapping(target = "related", ignore = true) // resolved by ProductService (needs the repository)
    @Mapping(target = "withRelated", ignore = true) // helper method on the record, not a property
    ProductResponse toResponse(Product product);

    @Named("relatedIds")
    default List<Long> relatedIds(List<RelatedLink> links) {
        return links.stream().map(RelatedLink::getRelatedId).toList();
    }

    List<ReviewResponse> toReviews(List<ProductReview> reviews);

    ReviewResponse toReview(ProductReview review);

    @Named("readTheme")
    default ThemeConfig readTheme(String json) {
        return ThemeJson.read(json);
    }

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "categoryNames", source = "category.names")
    @Mapping(target = "names", source = "translations")
    @Mapping(target = "imageUrl", source = "media", qualifiedByName = "firstImageUrl")
    @Mapping(target = "templateCode", source = "template.code")
    ProductSummaryResponse toSummary(Product product);

    List<MediaResponse> toMediaResponses(List<Media> media);

    Map<String, ProductText> toTexts(Map<String, ProductTranslation> translations);

    ProductText toText(ProductTranslation translation);

    List<FeatureResponse> toFeatures(List<ProductFeature> features);

    FeatureResponse toFeature(ProductFeature feature);

    List<FaqResponse> toFaqs(List<ProductFaq> faqs);

    FaqResponse toFaq(ProductFaq faq);

    Map<String, FaqText> toFaqTexts(Map<String, FaqTranslation> texts);

    FaqText toFaqText(FaqTranslation text);

    @Named("firstImageUrl")
    default String firstImageUrl(List<Media> media) {
        return media.stream()
                .filter(m -> m.getType() == MediaKind.IMAGE)
                .map(Media::getUrl)
                .findFirst()
                .orElse(null);
    }

    // lang -> name only, for list views
    default Map<String, String> toNames(Map<String, ProductTranslation> translations) {
        Map<String, String> names = new HashMap<>();
        translations.forEach((lang, t) -> names.put(lang, t.getName()));
        return names;
    }
}

