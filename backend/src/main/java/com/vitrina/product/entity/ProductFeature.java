package com.vitrina.product.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "product_feature")
public class ProductFeature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private int position;

    // lang -> text, stored in the product_feature_translation table
    @ElementCollection
    @CollectionTable(name = "product_feature_translation", joinColumns = @JoinColumn(name = "feature_id"))
    @MapKeyColumn(name = "lang", length = 2)
    @Column(name = "text", nullable = false, length = 500)
    @BatchSize(size = 50)
    private Map<String, String> texts = new HashMap<>();

    protected ProductFeature() {
    }

    ProductFeature(Product product, int position, Map<String, String> texts) {
        this.product = product;
        this.position = position;
        this.texts = new HashMap<>(texts);
    }

    public Long getId() { return id; }
    public int getPosition() { return position; }
    public Map<String, String> getTexts() { return texts; }
}
