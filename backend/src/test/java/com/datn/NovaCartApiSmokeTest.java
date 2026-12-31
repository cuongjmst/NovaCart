package com.datn;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Smoke test tích hợp kiểm tra toàn bộ chuỗi Spring Security + Controller + Service + SQL Server (menswear_shop):
 *  - Health endpoint & HTTP Security Headers (nosniff, DENY, Referrer-Policy)
 *  - Storefront catalog: danh mục, sản phẩm mới, sản phẩm giảm giá, lọc theo danh mục cha (gồm danh mục con), tìm kiếm, chi tiết
 *  - Bảo mật JWT: token lỗi/giả không gây 500; endpoint bảo vệ trả 401 JSON sạch; đăng nhập sai trả 401 không lộ stacktrace
 */
@SpringBootTest(classes = BackendApplication.class)
class NovaCartApiSmokeTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(this.webApplicationContext)
                .apply(springSecurity())
                .build();
    }

    @Test
    void healthEndpointReturnsUpAndSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("NovaCart API"));
    }

    @Test
    void publicCatalogEndpointsReturnSeededData() throws Exception {
        mockMvc.perform(get("/api/home/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())))
                .andExpect(jsonPath("$[0].categoryId").isNumber())
                .andExpect(jsonPath("$[0].categoryName").isNotEmpty());

        mockMvc.perform(get("/api/home/products/newest").param("page", "0").param("size", "8"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())))
                .andExpect(jsonPath("$.totalElements", greaterThan(0)));

        mockMvc.perform(get("/api/home/products/sale").param("page", "0").param("size", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())));

        // Danh mục cha "Áo" (id=6) phải trả sản phẩm thuộc các danh mục con (Áo thun, Áo sơ mi...)
        mockMvc.perform(get("/api/home/products/category/6").param("page", "0").param("size", "8"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())))
                .andExpect(jsonPath("$.totalElements", greaterThan(0)));

        mockMvc.perform(get("/api/home/products/search").param("keyword", "Áo").param("size", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())));

        mockMvc.perform(get("/api/home/products/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.productId").value(1))
                .andExpect(jsonPath("$.variants", not(empty())));
    }

    @Test
    void invalidBearerTokenIsSafelyIgnoredAndProtectedEndpointsReturn401() throws Exception {
        // Token hỏng trên public endpoint -> vẫn 200 (không 500)
        mockMvc.perform(get("/api/home/categories")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isOk());

        // Token hỏng trên protected endpoint -> 401 JSON
        mockMvc.perform(get("/api/cart")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // Admin endpoint không có token -> 401 JSON
        mockMvc.perform(get("/api/admin/orders"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void loginWithWrongCredentialsReturnsClean401WithoutStacktrace() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"admin\",\"password\":\"wrong-password-123\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(content().string(not(containsString("Exception"))))
                .andExpect(content().string(not(containsString("stackTrace"))));
    }

    @Test
    @WithMockUser(username = "long", roles = {"CUSTOMER"})
    void customerCannotAccessAdminOrders() throws Exception {
        mockMvc.perform(get("/api/admin/orders"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void adminOrdersEndpointLoadsOnlinePosAndReturnedOrdersCleanly() throws Exception {
        mockMvc.perform(get("/api/admin/orders").param("page", "0").param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())))
                .andExpect(jsonPath("$.totalElements", greaterThan(0)));
    }
}
