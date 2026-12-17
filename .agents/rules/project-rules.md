---
trigger: always_on
---

# Quy tắc Dự án Web Profile Cá nhân & Quản trị CRUD (HTML5 / CSS3 / Vanilla JS + GAS)

1. **Stack & Cấu trúc phẳng**:
   - Chỉ dùng HTML5, CSS3, Vanilla JS thuần (không framework, không bundler, không ES module để mở được trực tiếp).
   - Toàn bộ file đặt phẳng ở thư mục gốc: `index.html`, `admin.html`, `style.css`, `config.js`, `app.js`, `admin.js`, `Code.gs`.
   - `config.js` luôn giữ `const GAS_WEBAPP_URL = ...` ở **dòng 1**, kèm các helper dùng chung (`escapeHTML`, `isGasConfigured`, `getSafeUrl`, `initThemeToggle`) và dữ liệu mẫu (`SAMPLE_DOCS`, `SAMPLE_WISHES`).

2. **Phân tách Công khai & Quản trị**:
   - `index.html` công khai không login: Góc Tài liệu **CHỈ XEM / LỌC / TÌM KIẾM**, tuyệt đối không có nút tạo/sửa/xóa; chỉ đặt 1 link nhỏ `"Quản trị"` ở footer trỏ sang `admin.html`.
   - `admin.html` tách riêng, bảo vệ bằng `ADMIN_KEY` lưu trong `PropertiesService.getScriptProperties()` của Google Apps Script (không hardcode mật khẩu trong JS frontend; chỉ lưu phiên tạm ở `sessionStorage`).

3. **Bảo mật & Chống lỗi CORS**:
   - Chống XSS bằng `textContent` hoặc `escapeHTML()`, kiểm tra URL hợp lệ (`http:` / `https:`) qua `getSafeUrl()` trước khi gán `href`.
   - Mọi request `POST` gửi JSON tới GAS phải dùng header `Content-Type: text/plain;charset=utf-8` để tránh lỗi CORS preflight.
   - `doPost(e)` trong `Code.gs` luôn dùng `LockService.getScriptLock()` để tránh ghi đè dữ liệu đồng thời.

4. **Giao diện & Responsive**:
   - Dùng chung `style.css` cho cả `index.html` và `admin.html`, hỗ trợ Dark/Light mode qua `data-theme="dark"`.
   - Đảm bảo hiển thị gọn gàng trên màn hình điện thoại (`375px`), không tràn ngang.
