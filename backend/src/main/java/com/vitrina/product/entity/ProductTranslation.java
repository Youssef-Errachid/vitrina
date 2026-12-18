package com.vitrina.product.entity;

import jakarta.persistence.*;

// One row of product_translation (the lang column is the map key in Product).
@Embeddable
public class ProductTranslation {

    @Column(name = "name", nullable = false, length = 200)
    private String name;

    // TEXT column: columnDefinition matches MySQL by name, @Lob matches H2 (CLOB) by type.
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    protected ProductTranslation() {
    }

    public ProductTranslation(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public String getName() { return name; }
    public String getDescription() { return description; }
}
