package com.vitrina.template.entity;

import jakarta.persistence.*;

// Rows are seeded by Flyway (V2__seed_templates.sql, replaced by V3__template_system.sql); the app only reads them.
@Entity
@Table(name = "template")
public class Template {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(length = 500)
    private String previewUrl;

    protected Template() {
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getPreviewUrl() { return previewUrl; }
}

