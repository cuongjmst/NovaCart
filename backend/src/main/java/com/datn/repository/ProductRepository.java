package com.datn.repository;

import com.datn.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Page<Product> findByStatusOrderByCreatedAtDesc(Product.Status status, Pageable pageable);

    Page<Product> findByStatusAndCategory_CategoryIdOrderByCreatedAtDesc(
            Product.Status status, Integer categoryId, Pageable pageable);

    /**
     * Lấy sản phẩm ACTIVE thuộc đúng danh mục được chọn HOẶC thuộc bất kỳ danh mục con nào của nó.
     * Giải quyết trường hợp trang chủ hiển thị danh mục cha (Áo, Quần...) trong khi sản phẩm gắn vào danh mục con (Áo thun, Quần jean...).
     */
    @Query("SELECT p FROM Product p LEFT JOIN p.category c LEFT JOIN c.parent parent " +
            "WHERE p.status = :status AND (c.categoryId = :categoryId OR parent.categoryId = :categoryId) " +
            "ORDER BY p.createdAt DESC")
    Page<Product> findByStatusAndCategoryTreeOrderByCreatedAtDesc(
            @Param("status") Product.Status status,
            @Param("categoryId") Integer categoryId,
            Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.status = 'ACTIVE' AND p.salePrice IS NOT NULL " +
            "ORDER BY p.createdAt DESC")
    Page<Product> findOnSaleProducts(Pageable pageable);

    Page<Product> findByStatusAndProductNameContainingIgnoreCase(
            Product.Status status, String keyword, Pageable pageable);

    // Dành riêng cho trang quản trị: KHÔNG lọc theo status, admin cần thấy cả
    // sản phẩm đang ẩn (INACTIVE) hoặc hết hàng (OUT_OF_STOCK) để quản lý
    Page<Product> findByProductNameContainingIgnoreCase(String keyword, Pageable pageable);
}
