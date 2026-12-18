package com.vitrina.order.repository;

import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    List<CustomerOrder> findAllByOrderByCreatedAtDescIdDesc();
    List<CustomerOrder> findByStatusOrderByCreatedAtDescIdDesc(OrderStatus status);
}
