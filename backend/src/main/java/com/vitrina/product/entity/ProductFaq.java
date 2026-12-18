package com.vitrina.product.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "product_faq")
public class ProductFaq {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private int position;

    // lang -> question/answer, stored in the product_faq_translation table
    @ElementCollection
    @CollectionTable(name = "product_faq_translation", joinColumns = @JoinColumn(name = "faq_id"))
    @MapKeyColumn(name = "lang", length = 2)
    @BatchSize(size = 50)
    private Map<String, FaqTranslation> texts = new HashMap<>();

    protected ProductFaq() {
    }

    ProductFaq(Product product, int position, Map<String, FaqTranslation> texts) {
        this.product = product;
        this.position = position;
        this.texts = new HashMap<>(texts);
    }

    public Long getId() { return id; }
    public int getPosition() { return position; }
    public Map<String, FaqTranslation> getTexts() { return texts; }
}
