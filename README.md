# EVENTORA — Make Every Moment Extraordinary

Đồ án môn **Thiết kế Web**: Website tổ chức sự kiện, cửa hàng mua phụ kiện & thuê thiết bị theo ngày, tích hợp **Event Studio 3D (WebGL)** và **Admin Dashboard** lưu trữ cục bộ trên trình duyệt.

---

## 1. Ý tưởng thiết kế & Thẩm mỹ giao diện (UI/UX)

- **Phong cách Editorial sang trọng:** Tập trung vào bố cục thoáng đãng, phân tầng thị giác rõ ràng và hình ảnh đồng bộ tỷ lệ (`1:1` cho sản phẩm, `16:10` cho dịch vụ và bài viết).
- **Hệ thống màu sắc đạt chuẩn tương phản WCAG AA/AAA:**
  - **Light Mode:** Nền chính kem ngà ấm (`#FAF7F2`), nền section xen kẽ (`#F2ECE1`), màu chủ đạo xanh rêu đậm (`#182822`), điểm nhấn vàng champagne (`#C8A464` / `#D9BB86`), chữ chính than chì (`#161B19`), chữ phụ (`#4A5550`).
  - **Dark Mode:** Nền than rêu sâu (`#111815`), bề mặt thẻ (`#1A2420`), chữ sáng ngà (`#F4F1EA`), đồng bộ hai chiều với thuộc tính `data-bs-theme` của Bootstrap 5.
- **Typography hài hòa:** Kết hợp font Serif (`Playfair Display` / `Cormorant Garamond`, fallback `Georgia`) cho tiêu đề và font Sans-serif hiện đại (`Be Vietnam Pro`, fallback `Segoe UI`) tối ưu hiển thị tiếng Việt.
- **Trải nghiệm chuyển trang & phản hồi mượt mà:**
  - Sử dụng **View Transitions API** kèm fallback CSS fade + slide-up (`320ms cubic-bezier(0.22, 1, 0.36, 1)`).
  - Thanh tiến trình màu champagne chạy trên đỉnh màn hình khi chuyển tuyến.
  - Hiệu ứng nâng thẻ (`-4px`) + zoom ảnh `1.04x` trong khung `overflow: hidden`; nút bấm có phản hồi nhấn (`scale(0.98)`); tôn trọng `prefers-reduced-motion`.

---

## 2. Công nghệ sử dụng

- **HTML5 ngữ nghĩa:** Cấu trúc `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`, hỗ trợ Accessibility (`skip-link`, `aria-label`, `focus-visible`).
- **Bootstrap 5.3.3 Local (chạy offline hoàn toàn):**
  - Hệ thống lưới Responsive: `container`, `row`, `col-*`, `row-cols-*` tương thích từ di động (`375px`) đến máy tính bảng (`768px`, `1024px`) và màn hình rộng (`1440px+`).
  - Thành phần chuẩn Bootstrap: `Navbar`, `Offcanvas` (menu mobile & bảng xem nhanh giỏ hàng/yêu thích), `Modal`, `Card`, `Badge`, `Toast`, `Accordion` (FAQ), `Pagination`, `Table Responsive`, `Form Validation` (`.is-invalid` & `.invalid-feedback`).
- **CSS3 Custom Properties:** Phân tách rõ thành 3 lớp (`style.css`, `editorial.css`, `polish.css`).
- **Three.js 3D Local Offline (`assets/vendor/three/`):**
  - **Studio 3D PBR:** Vật liệu thực tế (gỗ, đá cẩm thạch, kính pha lê, kim loại mạ vàng champagne), bóng đổ mềm `PCFSoftShadowMap`, hiệu ứng Spotlight & bụi vàng champagne, **kéo thả trực tiếp vật phẩm bằng chuột** (`Raycaster`), **chế độ Tham quan toàn màn hình 360°** di chuyển tự do (WASD / Mũi tên / phím cảm ứng) và **đổi màu nền tổng thể trang Studio theo từng chủ đề**.
  - **Sân khấu 3D Trang chủ & Xem 3D sản phẩm:** Khối "Mô phỏng ý tưởng trước khi tổ chức" chạy Three.js trực tiếp với 4 Concept màu sắc và nút **"Xem 3D"** trên từng thẻ sản phẩm.
- **Sticky Glassmorphism Navbar & Floating Compare Bar:**
  - Thanh điều hướng kính mờ tự động kích hoạt `.navbar-scrolled` khi cuộn (`window.scrollY > 40`), hỗ trợ đầy đủ Light & Dark Mode.
  - Thanh **Floating Compare Bar** ở đáy màn hình và **Bootstrap `#compareModal`** đối chiếu chi tiết tối đa 4 sản phẩm theo cột, thêm vào giỏ trực tiếp.
- **JavaScript ES6+ (Vanilla JS):** Định tuyến SPA hash 21 tuyến, kiểm tra dữ liệu chặt chẽ, tìm kiếm tiếng Việt không dấu, quản lý giỏ hàng & trùng lịch thuê, quản trị CRUD.
- **Lưu trữ:** `LocalStorage` & `SessionStorage` (hỗ trợ xuất/nhập bản sao JSON).

---

## 3. Tính năng chính & Ràng buộc nghiệp vụ

1. **Cửa hàng mua & thuê thiết bị:** 64 sản phẩm, 16 danh mục, lọc theo từ khóa không dấu, hình thức mua/thuê, danh mục, khoảng giá, sắp xếp, phân trang, xem nhanh, so sánh tối đa 3 sản phẩm.
2. **Giỏ hàng, Tồn kho & Mã giảm giá:**
   - Tự động kiểm tra tồn kho khả dụng theo từng khoảng ngày thuê (hỗ trợ thuê trong ngày `end >= start` và chặn chọn ngày quá khứ).
   - Tự động giới hạn số lượng về mức tồn kho còn trống và hiển thị Toast cảnh báo nếu vượt quá.
   - Mã giảm giá không phân biệt hoa/thường, kiểm tra tồn tại, hạn sử dụng và giá trị đơn hàng tối thiểu (`EVENT10`, `WELCOME5`, `TET15`, `NOEL20`, `LOVE8`).
3. **Validation trực quan (Bootstrap `.is-invalid` / `.invalid-feedback`):**
   - Kiểm tra họ tên tiếng Việt (`>= 2` ký tự, không chứa số/ký tự đặc biệt), SĐT Việt Nam (`/^(0|\+84)(3|5|7|8|9)[0-9]{8}$/`), email chuẩn, địa chỉ khi giao tận nơi, ngày/giờ sự kiện hợp lệ, mật khẩu `>= 6` ký tự và xác nhận mật khẩu.
   - Tự động xóa báo lỗi khi người dùng nhập lại và chống spam click nút gửi.
4. **Event Studio 3D (WebGL):** 15 chủ đề không gian, xoay/zoom camera, thêm/xóa/di chuyển/đổi màu vật dụng, đổi màu tường/sàn/ánh sáng, chụp ảnh PNG, lưu/mở thiết kế và chuyển vật dụng liên kết vào giỏ hàng.
5. **Admin Dashboard:** Thống kê KPI, biểu đồ doanh thu theo tháng, quản trị CRUD đầy đủ với kiểm tra dữ liệu chặt chẽ, xuất/nhập JSON và khôi phục dữ liệu mẫu.

---

## 4. Cấu trúc thư mục

```text
Eventora_v3/
├── index.html                        # Khung HTML5 ngữ nghĩa & Bootstrap 5 components
├── css/
│   ├── style.css                     # Biến màu Light/Dark, Typography, View Transitions
│   ├── editorial.css                 # Bố cục Editorial, Hero, Cards, Studio 3D, Footer
│   └── polish.css                    # Form Validation, Accordion, Responsive & Reduced Motion
├── js/
│   ├── store.js                      # LocalStorage DB, tính ngày thuê, tồn kho & voucher
│   ├── app.js                        # SPA Router, Bootstrap controllers, Validation & CRUD
│   ├── studio.js                     # Động cơ đồ họa WebGL 3D & điều khiển phòng sự kiện
│   └── photos.js                     # Tải ảnh Pexels và tự động dự phòng SVG khi offline
├── data/
│   ├── seed.js                       # Dữ liệu mẫu khởi tạo offline
│   ├── photos.js                     # Danh sách mã ảnh tham khảo
│   └── *.json                        # Dữ liệu mẫu dạng JSON
├── assets/
│   ├── vendor/bootstrap/             # Bootstrap 5.3.3 local (CSS & Bundle JS)
│   └── images/                       # 79 hình minh họa SVG dự phòng cục bộ
├── tests/
│   └── smoke.cjs                     # Kiểm thử tự động logic bằng Node.js
└── README.md
```

---

## 5. Hướng dẫn chạy dự án

### Cách 1: Dùng VS Code Live Server (Khuyến nghị)
1. Mở thư mục `Eventora_v3` trong **Visual Studio Code**.
2. Nhấp chuột phải vào `index.html` → chọn **Open with Live Server**.

### Cách 2: Chạy bằng Python hoặc `START.bat`
```bash
python -m http.server 8000
```
Sau đó mở trình duyệt tại địa chỉ `http://localhost:8000/`.

### Tài khoản demo đăng nhập
- **Khách hàng:** `demo@eventora.vn` / Mật khẩu: `123456`
- **Quản trị viên:** `admin@eventora.vn` / Mật khẩu: `123456`

### Chạy kiểm thử tự động (Node.js 18+)
```bash
node tests/smoke.cjs
```
#   w e b _ s u K i e n  
 