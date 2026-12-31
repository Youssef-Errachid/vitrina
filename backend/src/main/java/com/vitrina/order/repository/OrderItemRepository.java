package com.vitrina.order.repository;

import com.vitrina.order.entity.OrderItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    @EntityGraph(attributePaths = {"product", "product.translations"})
    @Query("select distinct i from OrderItem i where i.order.id in :orderIds order by i.id")
    List<OrderItem> findAllByOrderIdsWithProduct(@Param("orderIds") Collection<Long> orderIds);
}
