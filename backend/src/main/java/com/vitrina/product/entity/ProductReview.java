package com.vitrina.product.entity;

import jakarta.persistence.*;

// A customer review entered by the admin. Reviews are product data: every template that
// has a reviews section shows the same ones, and switching templates keeps them.
@Entity
@Table(name = "product_review")
public class ProductReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, length = 100)
    private String author;

    @Column(length = 100)
    private String city;

    @Column(nullable = false)
    private int rating;

    @Column(nullable = false, length = 1000)
    private String body;

    // Cleaned values from the request, before they become rows.
    public record Data(String author, String city, int rating, String body) {
    }

    protected ProductReview() {
    }

    ProductReview(Product product, int position, String author, String city, int rating, String body) {
        this.product = product;
        this.position = position;
        this.author = author;
        this.city = city;
        this.rating = rating;
        this.body = body;
    }

    public Long getId() { return id; }
    public int getPosition() { return position; }
    public String getAuthor() { return author; }
    public String getCity() { return city; }
    public int getRating() { return rating; }
    public String getBody() { return body; }
}
