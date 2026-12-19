package com.vitrina.product.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

// One row of product_related: a product the admin shows under this one, in display order.
// Only the id is kept so a related product can be edited or deleted on its own (the FK cascades).
@Embeddable
public class RelatedLink {

    @Column(name = "related_id", nullable = false)
    private Long relatedId;

    @Column(name = "position", nullable = false)
    private int position;

    protected RelatedLink() {
    }

    RelatedLink(Long relatedId, int position) {
        this.relatedId = relatedId;
        this.position = position;
    }

    public Long getRelatedId() { return relatedId; }
    public int getPosition() { return position; }
}
