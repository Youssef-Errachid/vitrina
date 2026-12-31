package com.vitrina.order.entity;

import com.vitrina.product.entity.Product;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

// Cash on delivery: the admin confirms each order with the customer on WhatsApp.
@Entity
@Table(name = "customer_order")
public class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String customerName;

    @Column(nullable = false, length = 30)
    private String phone;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(length = 500)
    private String address;

    // Column is VARCHAR(20); keep Hibernate from expecting a MySQL ENUM.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private OrderStatus status = OrderStatus.NEW;

    @Column(length = 2)
    private String lang;

    @Column(length = 1000)
    private String note;

    @Column(name = "duplicate_of_order_id")
    private Long duplicateOfOrderId;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // Ad attribution captured from the URL; nullable and truncated by the service.
    @Column(length = 255)
    private String utmSource;

    @Column(length = 255)
    private String utmMedium;

    @Column(length = 255)
    private String utmCampaign;

    @Column(length = 255)
    private String utmContent;

    @Column(length = 255)
    private String utmTerm;

    @Column(length = 500)
    private String fbclid;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    private List<OrderItem> items = new ArrayList<>();

    protected CustomerOrder() {
    }

    public CustomerOrder(String customerName, String phone, String city, String address, String lang) {
        this.customerName = customerName;
        this.phone = phone;
        this.city = city;
        this.address = address;
        this.lang = lang;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public CustomerOrder(String customerName, String phone, String city, String address) {
        this(customerName, phone, city, address, null);
    }

    public void addItem(Product product, int quantity, BigDecimal unitPrice) {
        items.add(new OrderItem(this, product, quantity, unitPrice));
    }

    public void changeStatus(OrderStatus next) {
        this.status = next;
    }

    public void changeDetails(String customerName, String phone, String city, String address, String note) {
        this.customerName = customerName;
        this.phone = phone;
        this.city = city;
        this.address = address;
        this.note = note;
    }

    public void markDuplicateOf(Long orderId) {
        this.duplicateOfOrderId = orderId;
    }

    public void addAttribution(String utmSource, String utmMedium, String utmCampaign,
                               String utmContent, String utmTerm, String fbclid) {
        this.utmSource = utmSource;
        this.utmMedium = utmMedium;
        this.utmCampaign = utmCampaign;
        this.utmContent = utmContent;
        this.utmTerm = utmTerm;
        this.fbclid = fbclid;
    }

    public BigDecimal getTotal() {
        return items.stream().map(OrderItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public Long getId() { return id; }
    public String getCustomerName() { return customerName; }
    public String getPhone() { return phone; }
    public String getCity() { return city; }
    public String getAddress() { return address; }
    public String getLang() { return lang; }
    public String getNote() { return note; }
    public Long getDuplicateOfOrderId() { return duplicateOfOrderId; }
    public OrderStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getUtmSource() { return utmSource; }
    public String getUtmMedium() { return utmMedium; }
    public String getUtmCampaign() { return utmCampaign; }
    public String getUtmContent() { return utmContent; }
    public String getUtmTerm() { return utmTerm; }
    public String getFbclid() { return fbclid; }
    public List<OrderItem> getItems() { return items; }
}
