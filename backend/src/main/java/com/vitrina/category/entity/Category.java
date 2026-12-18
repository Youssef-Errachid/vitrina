package com.vitrina.category.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "category")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String slug;

    // lang -> name, stored in the category_translation table
    @ElementCollection
    @CollectionTable(name = "category_translation", joinColumns = @JoinColumn(name = "category_id"))
    @MapKeyColumn(name = "lang", length = 2)
    @Column(name = "name", nullable = false, length = 150)
    @BatchSize(size = 50) // loads names for many categories in one query, not one per category
    private Map<String, String> names = new HashMap<>();

    protected Category() {
    }

    public Category(String slug, Map<String, String> names) {
        this.slug = slug;
        this.names = new HashMap<>(names);
    }

    public void update(String slug, Map<String, String> names) {
        this.slug = slug;
        this.names.clear();
        this.names.putAll(names);
    }

    public Long getId() { return id; }
    public String getSlug() { return slug; }
    public Map<String, String> getNames() { return names; }
}