package com.vitrina.media.entity;

import com.vitrina.product.entity.Product;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

// Only the URL is stored; the file itself lives in Cloudinary.
@Entity
@Table(name = "media")
public class Media {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    // Column is VARCHAR(10); keep Hibernate from expecting a MySQL ENUM.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "type", nullable = false, length = 10)
    private MediaKind type;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(nullable = false)
    private int position;

    protected Media() {
    }

    public Media(Product product, MediaKind type, String url, int position) {
        this.product = product;
        this.type = type;
        this.url = url;
        this.position = position;
    }

    public void replaceFile(MediaKind type, String url) {
        this.type = type;
        this.url = url;
    }

    public void moveTo(int position) {
        this.position = position;
    }

    public Long getId() { return id; }
    public MediaKind getType() { return type; }
    public String getUrl() { return url; }
    public int getPosition() { return position; }
}

