# KIẾN TRÚC HỆ THỐNG: Paradise Gym - Backend

## 📌 Tổng quan dự án
- **Mục tiêu:** Xây dựng hệ thống quản lý phòng GYM (Hội viên, PT, Gói tập, Lịch tập, Doanh thu).
- **Tech stack:** Node.js (ES Modules), Express.js, SQLite (better-sqlite3), JWT, Multer.
- **Phiên bản hiện tại:** v1.0.0
- **Cập nhật lần cuối:** 2026-05-08

## 🏗️ Kiến trúc tổng thể
Hệ thống được xây dựng theo mô hình **MVC (Model-View-Controller)** đơn giản:
- **Routes**: Định nghĩa các endpoint API.
- **Controllers**: Xử lý logic nghiệp vụ và tương tác với Database.
- **Middlewares**: Xử lý Auth, RBAC, Upload ảnh, Error Handling.
- **Database**: SQLite xử lý các ràng buộc qua Triggers và tổng hợp dữ liệu qua Views.

## 📁 Cấu trúc thư mục
```
Be_Gym/
├── src/
│   ├── config/       # Cấu hình DB, Cloudinary
│   ├── controllers/  # Logic xử lý API
│   ├── middlewares/  # Auth, RBAC, Check role
│   ├── routes/       # Định nghĩa các tuyến đường API
│   ├── utils/        # Helper functions (Response, Audit, Cloudinary)
│   └── app.js        # Cấu hình chính của Express
├── database/         # Chứa file SQLite .db
├── init-db.js        # Script khởi tạo Database ban đầu
├── index.js          # Entry point của ứng dụng
├── .env              # Biến môi trường
└── README.md         # Hướng dẫn dự án
```

## ⚙️ Các thành phần hệ thống
### 1. Authentication Service
- **Vai trò:** Quản lý đăng nhập và cấp quyền.
- **Công nghệ:** JWT (JSON Web Token), bcryptjs.

### 2. Member Management
- **Vai trò:** Quản lý thông tin hội viên, PT và nhân viên.
- **API:** `/api/members`, `/api/trainers`.

### 3. Package & Registration
- **Vai trò:** Quản lý gói tập gym/PT và lịch sử đăng ký.
- **API:** `/api/packages`, `/api/registrations`.

### 4. Schedule (Lịch tập)
- **Vai trò:** Quản lý lịch dạy của PT và lịch tập của hội viên.
- **API:** `/api/pt/schedules`.

## 🔌 Chức năng hệ thống (Trạng thái triển khai)
| STT | Chức năng | Mô tả | Module | Trạng thái |
|-----|-----------|-------|--------|------------|
| 1   | Auth      | Đăng nhập, Profile | Auth | ✅ |
| 2   | Hội viên  | Quản lý hồ sơ | Members | ✅ |
| 3   | Gói tập   | Quản lý gói gym/PT | Packages | ✅ |
| 4   | Lịch tập  | Đăng ký, Xác nhận | Schedules | ✅ |
| 5   | Doanh thu | Thống kê dashboard | Revenue | ✅ |

## 📝 Lịch sử thay đổi kiến trúc
| Ngày | Thay đổi | Lý do |
|------|----------|-------|
| 2026-05-08 | Khởi tạo kiến trúc ban đầu | Thiết lập nền móng dự án |
