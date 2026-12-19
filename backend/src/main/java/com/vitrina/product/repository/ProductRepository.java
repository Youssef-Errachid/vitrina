package com.vitrina.product.repository;

import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
    List<Product> findAllByOrderByIdDesc();
    Optional<Product> findBySlugAndStatus(String slug, ProductStatus status);

    // Default "related products": latest published products of the same category.
    List<Product> findTop4ByCategoryIdAndStatusAndIdNotOrderByIdDesc(Long categoryId, ProductStatus status, Long id);

    // Store listing: optional category filter and search on the name in any language.
    @Query("""
            select distinct p from Product p join p.translations t
            where p.status = :status
              and (:categoryId is null or p.category.id = :categoryId)
              and (:search is null or lower(t.name) like lower(concat('%', :search, '%')))
            order by p.id desc
            """)
    List<Product> search(@Param("status") ProductStatus status,
                         @Param("categoryId") Long categoryId,
                         @Param("search") String search);
}

