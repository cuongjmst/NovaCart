# NovaCart — Thương mại điện tử Thời trang Nam (Menswear E-Commerce)

Hệ thống bán lẻ thời trang nam full-stack xây dựng với **Spring Boot 4 (Java 17/21)**, **SQL Server (`menswear_shop`)**, **React 19 + TypeScript + Vite 8 + Tailwind CSS 4** và xác thực **JWT + RBAC**.

## Tính năng chính

- **Cửa hàng (Storefront)**: Trang chủ, danh mục cha/con, tìm kiếm sản phẩm, lọc theo danh mục (hỗ trợ cả danh mục cha gồm toàn bộ danh mục con), sản phẩm mới nhất & đang giảm giá, trang chi tiết sản phẩm (chọn size/màu theo biến thể tồn kho), đánh giá sản phẩm (chỉ khách đã mua & hoàn tất đơn).
- **Khách hàng**: Đăng ký/Đăng nhập JWT, quản lý sổ địa chỉ giao hàng, giỏ hàng kiểm tra tồn kho theo biến thể, đặt hàng (Checkout) áp dụng mã giảm giá (Voucher), theo dõi & huỷ đơn hàng (tự hoàn tồn kho trong transaction).
- **Quản trị (`/admin`)**: Quản lý Sản phẩm & biến thể, Danh mục & Thương hiệu, Mã giảm giá (Voucher), Đơn hàng (chuyển trạng thái theo workflow hợp lệ, hỗ trợ cả đơn Online & POS), Người dùng (khoá/mở khoá tài khoản).
- **Bảo mật (ATTT)**:
  - Tách toàn bộ mật khẩu DB (`DB_PASSWORD`) & khoá ký JWT (`JWT_SECRET`) ra file `.env` (git-ignored), cung cấp `.env.example`.
  - Mật khẩu băm 1 chiều bằng BCrypt, JWT stateless HS256, kiểm tra trạng thái khoá tài khoản ngay trong `JwtAuthFilter`, xử lý an toàn token lỗi/hết hạn (không ném 500).
  - HTTP Security Headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - Ẩn stacktrace nội bộ (`server.error.include-stacktrace=never`), CORS giới hạn đúng nguồn frontend (`http://localhost:5174`).

## Cấu hình cổng (Ports)

| Dịch vụ | URL mặc định | Ghi chú |
|---|---|---|
| Backend API (Spring Boot) | `http://localhost:8081` | Cấu hình qua `SERVER_PORT` trong `.env` |
| Frontend Web (Vite + React) | `http://localhost:5174` | Proxy `/api` -> `http://localhost:8081` |
| Database (SQL Server) | `localhost:1433` | Database `menswear_shop` |

## Cơ sở dữ liệu SQL Server (`menswear_shop`)

- File schema đầy đủ: `menswear_db_mssql.sql` (đồng bộ tại `D:\many-db\02_novacart\menswear_db_mssql.sql`).
- File View quản trị SSMS: `D:\many-db\02_novacart\novacart_ssms_views.sql` gồm 5 view tra cứu nhanh trong SSMS (`menswear_shop -> Views`):
  - `dbo.vw_novacart_orders` — Tổng hợp đơn hàng Online/POS, voucher & doanh thu
  - `dbo.vw_novacart_inventory` — Tồn kho sản phẩm, biến thể & cảnh báo sắp/hết hàng
  - `dbo.vw_novacart_category_summary` — Thống kê sản phẩm theo danh mục cha/con
  - `dbo.vw_novacart_customers_rbac` — Tài khoản, phân quyền RBAC & tổng chi tiêu
  - `dbo.vw_novacart_vouchers` — Tình trạng và lượt sử dụng mã giảm giá

## Hướng dẫn khởi chạy trên Windows (CMD)

### 1. Cấu hình biến môi trường

Sao chép `.env.example` thành `.env` ở thư mục gốc dự án và điền mật khẩu SQL Server + `JWT_SECRET` (tối thiểu 32 ký tự):

```cmd
copy .env.example .env
```

### 2. Chạy Backend (Cổng `8081`)

Mở cửa sổ CMD thứ 1:

```cmd
cd /d D:\many-project\NovaCart\backend
mvnw.cmd spring-boot:run
```

Kiểm tra backend hoạt động: truy cập `http://localhost:8081/api/health` -> `{"status":"UP","service":"NovaCart API",...}`.

### 3. Chạy Frontend (Cổng `5174`)

Mở cửa sổ CMD thứ 2:

```cmd
cd /d D:\many-project\NovaCart\frontend
npm install
npm run dev
```

Mở trình duyệt tại: **http://localhost:5174** (hoặc chạy nhanh cả 2 server bằng file `start.bat`).

## Kiểm thử & Build

```cmd
:: 1. Backend compile + integration smoke tests (Spring Security, Catalog, RBAC, SQL Server)
cd /d D:\many-project\NovaCart\backend
mvnw.cmd test

:: 2. Frontend TypeScript check + production build
cd /d D:\many-project\NovaCart\frontend
npx tsc --noEmit
npm run build

:: 3. Playwright E2E (khi Backend 8081 và Frontend 5174 đang chạy)
cd /d D:\many-project\NovaCart\frontend
npm run test:e2e
```
