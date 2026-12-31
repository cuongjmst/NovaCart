-- =====================================================
-- DATABASE: NovaCart — Website bán quần áo nam (Spring Boot + SQL Server + React)
-- DBMS: Microsoft SQL Server (T-SQL)
-- Schema đồng bộ với thực tế database menswear_shop & JPA Entities
-- =====================================================

IF DB_ID('menswear_shop') IS NOT NULL
BEGIN
    ALTER DATABASE menswear_shop SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE menswear_shop;
END
GO

CREATE DATABASE menswear_shop;
GO

USE menswear_shop;
GO

-- =====================================================
-- 1. PHÂN QUYỀN (ROLE) + TÀI KHOẢN (USER)
-- =====================================================

CREATE TABLE roles (
    role_id     INT IDENTITY(1,1) PRIMARY KEY,
    role_name   NVARCHAR(50) NOT NULL UNIQUE   -- ADMIN, CUSTOMER, STAFF
);
GO

INSERT INTO roles (role_name) VALUES (N'ADMIN'), (N'CUSTOMER'), (N'STAFF');
GO

CREATE TABLE role_permission (
    permission_code VARCHAR(50) NOT NULL,
    role_name       VARCHAR(20) NOT NULL,
    granted         BIT NOT NULL DEFAULT 1,
    PRIMARY KEY (permission_code, role_name)
);
GO

CREATE TABLE users (
    user_id         BIGINT IDENTITY(1,1) PRIMARY KEY,
    username        NVARCHAR(50)  NOT NULL UNIQUE,
    password        NVARCHAR(255) NOT NULL,        -- BCrypt hash
    email           NVARCHAR(100) NOT NULL UNIQUE,
    full_name       NVARCHAR(100),
    phone           NVARCHAR(20),
    avatar_url      NVARCHAR(255),
    is_active       BIT DEFAULT 1,
    created_at      DATETIME2 DEFAULT SYSDATETIME(),
    updated_at      DATETIME2 DEFAULT SYSDATETIME()
);
GO

CREATE TABLE user_roles (
    user_id     BIGINT NOT NULL,
    role_id     INT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE
);
GO

CREATE TABLE addresses (
    address_id      BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    receiver_name   NVARCHAR(100) NOT NULL,
    phone           NVARCHAR(20) NOT NULL,
    province        NVARCHAR(100),
    district        NVARCHAR(100),
    ward            NVARCHAR(100),
    detail_address  NVARCHAR(255),
    is_default      BIT DEFAULT 0,
    latitude        FLOAT NULL,
    longitude       FLOAT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
GO

-- =====================================================
-- 2. LOẠI QUẦN ÁO (CATEGORY) - hỗ trợ danh mục cha/con
-- =====================================================

CREATE TABLE categories (
    category_id     INT IDENTITY(1,1) PRIMARY KEY,
    category_name   NVARCHAR(100) NOT NULL,
    parent_id       INT NULL,
    slug            NVARCHAR(150) UNIQUE,
    description     NVARCHAR(MAX),
    is_active       BIT DEFAULT 1,
    image_url       VARCHAR(255) NULL,
    FOREIGN KEY (parent_id) REFERENCES categories(category_id)
);
GO

-- =====================================================
-- 3. THƯƠNG HIỆU (BRAND)
-- =====================================================

CREATE TABLE brands (
    brand_id    INT IDENTITY(1,1) PRIMARY KEY,
    brand_name  NVARCHAR(100) NOT NULL UNIQUE,
    logo_url    NVARCHAR(255)
);
GO

-- =====================================================
-- 4. SẢN PHẨM (PRODUCT), ẢNH & BIẾN THỂ
-- =====================================================

CREATE TABLE products (
    product_id      BIGINT IDENTITY(1,1) PRIMARY KEY,
    product_name    NVARCHAR(200) NOT NULL,
    slug            NVARCHAR(220) UNIQUE,
    description     NVARCHAR(MAX),
    category_id     INT NOT NULL,
    brand_id        INT NULL,
    price           DECIMAL(12,2) NOT NULL,
    sale_price      DECIMAL(12,2) NULL,
    material        NVARCHAR(100),
    status          NVARCHAR(20) DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE','INACTIVE','OUT_OF_STOCK')),
    created_at      DATETIME2 DEFAULT SYSDATETIME(),
    updated_at      DATETIME2 DEFAULT SYSDATETIME(),
    created_by      BIGINT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(category_id),
    FOREIGN KEY (brand_id) REFERENCES brands(brand_id),
    FOREIGN KEY (created_by) REFERENCES users(user_id)
);
GO

CREATE TABLE product_images (
    image_id        BIGINT IDENTITY(1,1) PRIMARY KEY,
    product_id      BIGINT NOT NULL,
    image_url       NVARCHAR(255) NOT NULL,
    is_thumbnail    BIT DEFAULT 0,
    display_order   INT DEFAULT 0,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);
GO

CREATE TABLE product_variants (
    variant_id      BIGINT IDENTITY(1,1) PRIMARY KEY,
    product_id      BIGINT NOT NULL,
    size            NVARCHAR(20) NOT NULL,
    color           NVARCHAR(50) NOT NULL,
    sku             NVARCHAR(100) UNIQUE,
    stock_quantity  INT DEFAULT 0,
    CONSTRAINT uq_product_size_color UNIQUE (product_id, size, color),
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);
GO

-- =====================================================
-- 5. GIỎ HÀNG (CART) & YÊU THÍCH (WISHLIST)
-- =====================================================

CREATE TABLE carts (
    cart_id     BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     BIGINT NOT NULL UNIQUE,
    created_at  DATETIME2 DEFAULT SYSDATETIME(),
    updated_at  DATETIME2 DEFAULT SYSDATETIME(),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
GO

CREATE TABLE cart_items (
    cart_item_id    BIGINT IDENTITY(1,1) PRIMARY KEY,
    cart_id         BIGINT NOT NULL,
    variant_id      BIGINT NOT NULL,
    quantity        INT NOT NULL DEFAULT 1,
    FOREIGN KEY (cart_id) REFERENCES carts(cart_id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE
);
GO

CREATE TABLE wishlist (
    wishlist_id BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    product_id  BIGINT NOT NULL,
    created_at  DATETIME2 DEFAULT SYSDATETIME(),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);
GO

-- =====================================================
-- 6. ĐƠN HÀNG (ORDER & ORDER ITEMS) - Online + POS + Voucher Snapshot
-- =====================================================

CREATE TABLE orders (
    order_id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id               BIGINT NULL,
    address_id            BIGINT NULL,
    order_code            NVARCHAR(50) UNIQUE,
    receiver_name         NVARCHAR(100) NULL,
    phone                 NVARCHAR(20) NULL,
    shipping_address      NVARCHAR(500) NULL,
    subtotal_amount       DECIMAL(14,2) NULL,
    discount_amount       DECIMAL(12,2) NOT NULL DEFAULT 0,
    voucher_code          NVARCHAR(50) NULL,
    shipping_fee          DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_amount          DECIMAL(14,2) NOT NULL,
    order_type            NVARCHAR(10) NOT NULL DEFAULT 'ONLINE'
                              CONSTRAINT CK_orders_order_type CHECK (order_type IN ('ONLINE','POS')),
    cashier_id            BIGINT NULL,
    status                NVARCHAR(20) DEFAULT 'PENDING'
                              CONSTRAINT CK_orders_status CHECK (status IN (
                                  'PENDING','CONFIRMED','SHIPPING','DELIVERED',
                                  'COMPLETED','CANCELLED','RETURN_REQUESTED','RETURNED'
                              )),
    payment_method        NVARCHAR(20) DEFAULT 'COD'
                              CHECK (payment_method IN ('COD','BANK_TRANSFER','MOMO','VNPAY')),
    payment_status        NVARCHAR(20) DEFAULT 'UNPAID'
                              CHECK (payment_status IN ('UNPAID','PAID','REFUNDED')),
    note                  NVARCHAR(500),
    return_reason         NVARCHAR(500) NULL,
    returned_at           DATETIME2 NULL,
    return_account_holder VARCHAR(100) NULL,
    return_account_number VARCHAR(50) NULL,
    return_bank_name      VARCHAR(100) NULL,
    version               BIGINT NULL,
    created_at            DATETIME2 DEFAULT SYSDATETIME(),
    updated_at            DATETIME2 DEFAULT SYSDATETIME(),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (address_id) REFERENCES addresses(address_id)
);
GO

CREATE TABLE order_items (
    order_item_id   BIGINT IDENTITY(1,1) PRIMARY KEY,
    order_id        BIGINT NOT NULL,
    variant_id      BIGINT NULL,
    product_name    NVARCHAR(200) NOT NULL,
    size            NVARCHAR(20),
    color           NVARCHAR(50),
    unit_price      DECIMAL(12,2) NOT NULL,
    quantity        INT NOT NULL,
    subtotal        DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id)
);
GO

-- =====================================================
-- 7. ĐÁNH GIÁ SẢN PHẨM (REVIEW)
-- =====================================================

CREATE TABLE reviews (
    review_id   BIGINT IDENTITY(1,1) PRIMARY KEY,
    product_id  BIGINT NOT NULL,
    user_id     BIGINT NOT NULL,
    rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     NVARCHAR(1000),
    created_at  DATETIME2 DEFAULT SYSDATETIME(),
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
GO

-- =====================================================
-- 8. MÃ GIẢM GIÁ (VOUCHER)
-- =====================================================

CREATE TABLE vouchers (
    voucher_id          INT IDENTITY(1,1) PRIMARY KEY,
    code                NVARCHAR(50) UNIQUE NOT NULL,
    discount_type       NVARCHAR(10) NOT NULL CHECK (discount_type IN ('PERCENT','AMOUNT')),
    discount_value      DECIMAL(12,2) NOT NULL,
    min_order_value     DECIMAL(12,2) DEFAULT 0,
    max_discount_amount DECIMAL(12,2) NULL,
    used_count          INT NOT NULL DEFAULT 0,
    start_date          DATE,
    end_date            DATE,
    usage_limit         INT DEFAULT 0,
    is_active           BIT DEFAULT 1
);
GO

-- =====================================================
-- INDEX
-- =====================================================

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_status   ON products(status);
CREATE INDEX idx_variants_product  ON product_variants(product_id);
CREATE INDEX idx_orders_user       ON orders(user_id);
CREATE INDEX idx_orders_status     ON orders(status);
GO

-- =====================================================
-- DỮ LIỆU MẪU CƠ BẢN (SEED DATA)
-- =====================================================

INSERT INTO users (username, password, email, full_name, is_active)
VALUES (N'admin', N'$2a$10$hashedpasswordplaceholder', N'admin@menswear.com', N'Quản trị viên', 1);
GO

INSERT INTO user_roles (user_id, role_id)
SELECT user_id, role_id FROM users, roles WHERE username = N'admin' AND role_name = N'ADMIN';
GO

INSERT INTO categories (category_name, slug) VALUES
(N'Áo', N'ao'),
(N'Quần', N'quan'),
(N'Đồ mặc trong', N'do-mac-trong'),
(N'Suit & Blazer', N'suit-blazer');
GO

INSERT INTO brands (brand_name) VALUES (N'Local Brand'), (N'No Brand');
GO
