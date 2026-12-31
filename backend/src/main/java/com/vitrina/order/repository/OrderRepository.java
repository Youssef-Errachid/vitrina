package com.vitrina.order.repository;

import com.vitrina.order.entity.CustomerOrder;
import com.vitrina.order.entity.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    List<CustomerOrder> findAllByOrderByCreatedAtDescIdDesc();
    List<CustomerOrder> findByStatusOrderByCreatedAtDescIdDesc(OrderStatus status);

    // Earlier order with the same phone and product, ignoring cancelled orders, within the window.
    @Query("""
            select o from CustomerOrder o join o.items i
            where o.phone = :phone and i.product.id = :productId
              and o.status <> :excludedStatus
              and o.createdAt >= :since
            order by o.createdAt desc, o.id desc
            """)
    List<CustomerOrder> findDuplicateCandidates(@Param("phone") String phone,
                                                @Param("productId") Long productId,
                                                @Param("excludedStatus") OrderStatus excludedStatus,
                                                @Param("since") LocalDateTime since,
                                                Pageable pageable);

    @Query(value = """
            select o from CustomerOrder o
            where (:status is null or o.status = :status)
              and (:hasQuery = false
                   or locate(:nameTerm, lower(o.customerName)) > 0
                   or (:idValue is not null and o.id = :idValue)
                   or (:phoneTerm <> '' and locate(:phoneTerm, o.phone) > 0))
            order by o.createdAt desc, o.id desc
            """, countQuery = """
            select count(o) from CustomerOrder o
            where (:status is null or o.status = :status)
              and (:hasQuery = false
                   or locate(:nameTerm, lower(o.customerName)) > 0
                   or (:idValue is not null and o.id = :idValue)
                   or (:phoneTerm <> '' and locate(:phoneTerm, o.phone) > 0))
            """)
    Page<CustomerOrder> search(@Param("status") OrderStatus status,
                               @Param("hasQuery") boolean hasQuery,
                               @Param("nameTerm") String nameTerm,
                               @Param("idValue") Long idValue,
                               @Param("phoneTerm") String phoneTerm,
                               Pageable pageable);

    @Query("""
            select o from CustomerOrder o
            where (:status is null or o.status = :status)
              and (:hasQuery = false
                   or locate(:nameTerm, lower(o.customerName)) > 0
                   or (:idValue is not null and o.id = :idValue)
                   or (:phoneTerm <> '' and locate(:phoneTerm, o.phone) > 0))
            order by o.createdAt desc, o.id desc
            """)
    List<CustomerOrder> searchAll(@Param("status") OrderStatus status,
                                  @Param("hasQuery") boolean hasQuery,
                                  @Param("nameTerm") String nameTerm,
                                  @Param("idValue") Long idValue,
                                  @Param("phoneTerm") String phoneTerm);
}
