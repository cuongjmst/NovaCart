package com.datn.controller;

import com.datn.dto.CategoryResponse;
import com.datn.dto.PageResponse;
import com.datn.dto.ProductDetailResponse;
import com.datn.dto.ProductResponse;
import com.datn.service.HomeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/home")
@RequiredArgsConstructor
public class HomeController {

    private static final int MAX_PAGE_SIZE = 100;

    private final HomeService homeService;

    @GetMapping("/categories")
    public List<CategoryResponse> getCategories() {
        return homeService.getRootCategories();
    }

    @GetMapping("/products/newest")
    public PageResponse<ProductResponse> getNewestProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return homeService.getNewestProducts(safePage(page, size));
    }

    @GetMapping("/products/category/{categoryId}")
    public PageResponse<ProductResponse> getProductsByCategory(
            @PathVariable Integer categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return homeService.getProductsByCategory(categoryId, safePage(page, size));
    }

    @GetMapping("/products/sale")
    public PageResponse<ProductResponse> getOnSaleProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return homeService.getOnSaleProducts(safePage(page, size));
    }

    @GetMapping("/products/{productId}")
    public ProductDetailResponse getProductDetail(@PathVariable Long productId) {
        return homeService.getProductDetail(productId);
    }

    @GetMapping("/products/search")
    public PageResponse<ProductResponse> searchProducts(
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        String trimmed = keyword == null ? "" : keyword.trim();
        if (trimmed.isEmpty()) {
            return homeService.getNewestProducts(safePage(page, size));
        }
        return homeService.searchProducts(trimmed, safePage(page, size));
    }

    private Pageable safePage(int page, int size) {
        int safeP = Math.max(page, 0);
        int safeS = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return PageRequest.of(safeP, safeS);
    }
}
