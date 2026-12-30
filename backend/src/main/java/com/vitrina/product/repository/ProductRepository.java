package com.vitrina.product.repository;

import com.vitrina.product.entity.Product;
import com.vitrina.product.entity.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
    List<Product> findAllByOrderByIdDesc();
    Optional<Product> findBySlugAndStatus(String slug, ProductStatus status);

    // Home page: published products explicitly selected by the admin, newest first.
    List<Product> findByStatusAndShowOnHomeTrueOrderByIdDesc(ProductStatus status);
}

