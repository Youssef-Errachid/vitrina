package com.vitrina.web;

import com.vitrina.media.entity.Media;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import com.vitrina.product.entity.ProductTranslation;
import com.vitrina.product.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.springframework.web.util.HtmlUtils.htmlEscape;

// Open Graph tags so WhatsApp/Facebook show the product photo, name and price (cahier §6 "Sharing").
@Service
public class ShareTagsService {

    public record ShareTags(String title, String headTags) {
    }

    private static final Map<String, String> LOCALES = Map.of("ar", "ar_MA", "fr", "fr_MA", "en", "en_US");
    private static final Map<String, String> CURRENCY = Map.of("ar", "درهم", "fr", "DH", "en", "MAD");
    private static final Map<String, String> COD = Map.of(
            "ar", "الدفع عند الاستلام", "fr", "Paiement à la livraison", "en", "Cash on delivery");
    private static final List<String> FALLBACK_ORDER = List.of("fr", "en", "ar");

    private final ProductRepository products;

    public ShareTagsService(ProductRepository products) {
        this.products = products;
    }

    @Transactional(readOnly = true)
    public Optional<ShareTags> forProduct(String slug, String requestedLang, String pageUrl) {
        String lang = requestedLang != null && LOCALES.containsKey(requestedLang) ? requestedLang : "fr";
        return products.findBySlugAndStatus(slug, ProductStatus.PUBLISHED)
                .map(product -> build(product, lang, pageUrl));
    }

    private ShareTags build(Product product, String lang, String pageUrl) {
        ProductTranslation text = textFor(product.getTranslations(), lang);
        String price = product.getPrice().setScale(2, RoundingMode.HALF_UP).toPlainString();
        String title = text.getName() + " · Vitrina";
        String headline = text.getName() + " — " + price + " " + CURRENCY.get(lang);
        String description = summary(text.getDescription(), price + " " + CURRENCY.get(lang) + " · " + COD.get(lang));

        StringBuilder tags = new StringBuilder("\n");
        meta(tags, "name", "description", description);
        meta(tags, "property", "og:type", "product");
        meta(tags, "property", "og:site_name", "Vitrina");
        meta(tags, "property", "og:title", headline);
        meta(tags, "property", "og:description", description);
        meta(tags, "property", "og:url", pageUrl);
        meta(tags, "property", "og:locale", LOCALES.get(lang));
        firstImage(product.getMedia()).ifPresent(url -> {
            meta(tags, "property", "og:image", url);
            if (url.contains("/upload/c_fill,w_1200,h_630")) {
                meta(tags, "property", "og:image:width", "1200");
                meta(tags, "property", "og:image:height", "630");
            }
            meta(tags, "property", "og:image:alt", text.getName());
        });
        meta(tags, "property", "product:price:amount", price);
        meta(tags, "property", "product:price:currency", "MAD");
        meta(tags, "name", "twitter:card", "summary_large_image");
        return new ShareTags(escape(title), tags.toString());
    }

    private static ProductTranslation textFor(Map<String, ProductTranslation> translations, String lang) {
        ProductTranslation text = translations.get(lang);
        if (text != null) {
            return text;
        }
        return FALLBACK_ORDER.stream().map(translations::get).filter(t -> t != null).findFirst()
                .orElse(new ProductTranslation("Vitrina", null));
    }

    // Price line first (always useful in a chat preview), then the start of the description.
    private static String summary(String description, String priceLine) {
        if (description == null || description.isBlank()) {
            return priceLine;
        }
        String flat = description.replaceAll("\\s+", " ").trim();
        String cut = flat.length() > 150 ? flat.substring(0, 147).trim() + "…" : flat;
        return priceLine + " · " + cut;
    }

    // Cloudinary resize: 1200x630 JPEG is what WhatsApp and Facebook display best.
    static Optional<String> firstImage(List<Media> media) {
        return media.stream()
                .filter(m -> m.getType() == MediaKind.IMAGE)
                .map(Media::getUrl)
                .findFirst()
                .map(url -> url.replace("/upload/q_auto,f_auto/", "/upload/c_fill,w_1200,h_630,q_auto,f_jpg/"));
    }

    // Escapes only < > & " ' so Arabic and accented letters stay readable.
    private static String escape(String value) {
        return htmlEscape(value, "UTF-8");
    }

    private static void meta(StringBuilder out, String attribute, String key, String value) {
        out.append("    <meta ").append(attribute).append("=\"").append(key)
                .append("\" content=\"").append(escape(value)).append("\" />\n");
    }
}
