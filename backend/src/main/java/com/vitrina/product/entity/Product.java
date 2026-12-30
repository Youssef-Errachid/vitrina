package com.vitrina.product.entity;

import com.vitrina.category.entity.Category;
import com.vitrina.media.entity.Media;
import com.vitrina.media.entity.MediaKind;
import com.vitrina.template.entity.Template;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "product")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "template_id", nullable = false)
    private Template template;

    @Column(nullable = false, unique = true, length = 150)
    private String slug;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(precision = 10, scale = 2)
    private BigDecimal oldPrice;

    // Column is VARCHAR(20); without @JdbcTypeCode Hibernate expects a MySQL ENUM type and validation fails.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ProductStatus status = ProductStatus.DRAFT;

    @Column(name = "show_on_home", nullable = false)
    private boolean showOnHome = false;

    // JSON text (see ThemeConfig); the column type is JSON in MySQL and H2.
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "theme_config")
    private String themeConfig;

    // lang -> name/description, stored in the product_translation table
    @ElementCollection
    @CollectionTable(name = "product_translation", joinColumns = @JoinColumn(name = "product_id"))
    @MapKeyColumn(name = "lang", length = 2)
    @BatchSize(size = 50)
    private Map<String, ProductTranslation> translations = new HashMap<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<ProductFeature> features = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<ProductFaq> faqs = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<Media> media = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<ProductReview> reviews = new ArrayList<>();

    // Related products chosen by the admin, stored in product_related.
    @ElementCollection
    @CollectionTable(name = "product_related", joinColumns = @JoinColumn(name = "product_id"))
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<RelatedLink> relatedLinks = new ArrayList<>();

    protected Product() {
    }

    public Product(Category category, Template template, String slug, BigDecimal price, BigDecimal oldPrice,
                   ProductStatus status, Map<String, ProductTranslation> translations) {
        update(category, template, slug, price, oldPrice, status, translations);
    }

    public void update(Category category, Template template, String slug, BigDecimal price, BigDecimal oldPrice,
                       ProductStatus status, Map<String, ProductTranslation> translations) {
        this.category = category;
        this.template = template;
        this.slug = slug;
        this.price = price;
        this.oldPrice = oldPrice;
        this.status = status;
        this.translations.clear();
        this.translations.putAll(translations);
    }

    // The list order becomes the position.
    public void replaceFeatures(List<Map<String, String>> featureTexts) {
        features.clear();
        for (int i = 0; i < featureTexts.size(); i++) {
            features.add(new ProductFeature(this, i, featureTexts.get(i)));
        }
    }

    public void replaceFaqs(List<Map<String, FaqTranslation>> faqTexts) {
        faqs.clear();
        for (int i = 0; i < faqTexts.size(); i++) {
            faqs.add(new ProductFaq(this, i, faqTexts.get(i)));
        }
    }

    public void replaceReviews(List<ProductReview.Data> reviewData) {
        reviews.clear();
        for (int i = 0; i < reviewData.size(); i++) {
            ProductReview.Data r = reviewData.get(i);
            reviews.add(new ProductReview(this, i, r.author(), r.city(), r.rating(), r.body()));
        }
    }

    public void replaceRelated(List<Long> relatedIds) {
        relatedLinks.clear();
        for (int i = 0; i < relatedIds.size(); i++) {
            relatedLinks.add(new RelatedLink(relatedIds.get(i), i));
        }
    }

    // Only the template changes: content, media, reviews and theme options stay as they are.
    public void changeTemplate(Template template) {
        this.template = template;
    }

    public void changeShowOnHome(boolean showOnHome) {
        this.showOnHome = showOnHome;
    }

    public void changeTheme(String themeConfig) {
        this.themeConfig = themeConfig;
    }

    // New media goes to the end.
    public Media addMedia(MediaKind kind, String url) {
        Media item = new Media(this, kind, url, media.size());
        media.add(item);
        return item;
    }

    public Long getId() { return id; }
    public Category getCategory() { return category; }
    public Template getTemplate() { return template; }
    public String getSlug() { return slug; }
    public BigDecimal getPrice() { return price; }
    public BigDecimal getOldPrice() { return oldPrice; }
    public ProductStatus getStatus() { return status; }
    public boolean isShowOnHome() { return showOnHome; }
    public String getThemeConfig() { return themeConfig; }
    public Map<String, ProductTranslation> getTranslations() { return translations; }
    public List<ProductFeature> getFeatures() { return features; }
    public List<ProductFaq> getFaqs() { return faqs; }
    public List<Media> getMedia() { return media; }
    public List<ProductReview> getReviews() { return reviews; }
    public List<RelatedLink> getRelatedLinks() { return relatedLinks; }
}

