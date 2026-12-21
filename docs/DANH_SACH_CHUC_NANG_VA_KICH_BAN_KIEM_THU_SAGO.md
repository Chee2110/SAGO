# BỘ CHỨC NĂNG & KỊCH BẢN KIỂM THỬ (TEST CASE) HỆ THỐNG SAGO

- **Phiên bản cập nhật:** `21/12/2026` (commit `0501b20`)
- **Phạm vi dữ liệu thực tế hiện tại:**
  - **PostgreSQL (`sago_postgres` cổng `5434`):** `6` Danh mục • `94` Loại hàng hóa • `10` Thương hiệu • `21` Nhóm hàng hóa • **`4.798` mã hàng hóa** • **`22.792` biến thể màu sắc** • `4.117` ảnh nhúng Excel • `8` vai trò RBAC • `8` tài khoản • `0` đơn hàng giả • `0` khách hàng giả.
  - **BOSOL AI (`localhost:8001`):** `256` tài liệu • `2.679` chunks • `6.979` Catalogue • `240` cặp mẫu đã học • Ollama Vision (`qwen2.5vl:7b`, `qwen2.5:7b`, `qwen3.8:27b`).
- **Tài khoản đăng nhập quản trị:** `admin@sago.vn` / `Sago@2026!`
- **Các đường dẫn hệ thống:**
  - Frontend: `http://localhost:3001`
  - Backend API & Swagger: `http://localhost:4000` / `http://localhost:4000/api/docs`
  - BOSOL AI Engine: `http://localhost:8001`

> **Quy ước kiểm thử:** Đánh dấu `[x]` khi Đạt (Pass), ghi chú `FAIL` + chụp ảnh màn hình nếu phát sinh lỗi.
> **Mức ưu tiên:** `P0` (Quan trọng nhất / Core) • `P1` (Chính) • `P2` (Bổ trợ).

---

## TỔNG QUAN DANH SÁCH MODULE

| STT | Module | Số Test Case | Đường dẫn chính |
| :---: | :--- | :---: | :--- |
| 1 | Khởi động, Đăng nhập & Phân quyền RBAC | 6 | `/auth/login`, `/settings/users`, `/settings/audit-logs` |
| 2 | Giao diện Chung, Sidebar & Navbar | 5 | Toàn hệ thống |
| 3 | Tính năng Bảng Toàn Hệ thống (Kéo cột, Lọc tiêu đề, Căn giữa) | 8 | `/products`, `/orders`, mọi bảng |
| 4 | Quản lý Hàng hóa (5 Tab PostgreSQL — 4.798 mã / 22.792 màu) | 12 | `/products` |
| 5 | Form Thêm / Sửa Hàng hóa (49 mục + Biến thể màu + 6 giá khoán) | 8 | `/products/new` |
| 6 | Nhập kho Hàng hóa (Đồng bộ 2 chiều PostgreSQL theo từng màu) | 8 | `/products/inbound` |
| 7 | Đọc & Bóc tách Bản vẽ BOSOL AI (Giao diện gốc full) | 9 | `/drawings` |
| 8 | Đối chiếu Bản vẽ với Kho SAGO & Gợi ý Mã thay thế | 7 | `/drawings/upload`, `/drawings/[id]/review` |
| 9 | Quản lý Đơn hàng, Báo giá, Tách/Gộp & Chính sách Giá | 9 | `/orders*`, `/settings/cpq-templates`, `/settings/pricing-policies` |
| 10 | Kho 2 Đơn vị, Xếp kệ, Thép dư & PDA QR | 6 | `/inventory*`, `/pda/scan` |
| 11 | Sản xuất, Điều độ Máy, Bảo trì & Kiểm định Chất lượng | 5 | `/manufacturing*`, `/shopfloor/terminal`, `/quality*`, `/maintenance` |
| 12 | Vận tải, Đội xe, Chặn xếp nhầm xe & POD | 5 | `/trips*`, `/fleet/*` |
| 13 | CRM, SRM, Mua hàng (3-Way Matching), Tài chính & Báo cáo | 6 | `/crm/*`, `/portal/*`, `/srm/*`, `/procurement*`, `/finance*`, `/reports*` |
| 14 | Trung tâm Điều hành, Sa bàn 3D & Truyền thông Nội bộ | 5 | `/`, `/dashboard`, `/departments`, `/copilot`, `/chat` |
| 15 | Kiểm thử Phi chức năng (Hiệu năng, Responsive Laptop, Dữ liệu sạch) | 5 | Toàn hệ thống |
| **Tổng** | **15 Module** | **104 TC** | — |

---

## 1. KHỞI ĐỘNG, ĐĂNG NHẬP & PHÂN QUYỀN RBAC

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-AUTH-01 | P0 | Kiểm tra health hệ thống | Mở `http://localhost:4000/api/v1/catalog/summary` và `http://localhost:3001/api/bosol/health` | — | Cả 2 trả JSON `200 OK`; `productsCount: 4798`, `variantsCount: 22792`, `status: "healthy"`, `ollamaOnline: true` |
| [ ] | TC-AUTH-02 | P0 | Đăng nhập thành công (`/auth/login`) | Mở `/auth/login` → nhập email/mật khẩu → bấm **Đăng nhập** | `admin@sago.vn` / `Sago@2026!` | Lưu token JWT, chuyển vào hệ thống, góc dưới Sidebar hiện `Quản trị viên` / `ADMIN` |
| [ ] | TC-AUTH-03 | P0 | Đăng nhập sai mật khẩu | Nhập mật khẩu sai → bấm **Đăng nhập** | `admin@sago.vn` / `sai123` | Hiển thị thông báo lỗi rõ ràng bằng tiếng Việt, không đăng nhập được |
| [ ] | TC-AUTH-04 | P1 | Quên mật khẩu & 2FA (`/auth/forgot-password`, `/auth/2fa`) | Mở lần lượt 2 đường dẫn | — | Trang render đầy đủ, không lỗi JS/Hydration |
| [ ] | TC-AUTH-05 | P1 | Kiểm tra API bảo vệ JWT | Chưa đăng nhập → mở `/orders` → kiểm tra danh sách đơn | — | Không rơi về dữ liệu giả (`Coteccons`, `ATAD` không được xuất hiện); báo trống sạch |
| [ ] | TC-AUTH-06 | P1 | Phân quyền 8 vai trò & Nhật ký (`/settings/users`, `/settings/audit-logs`) | Sau khi đăng nhập → mở 2 trang | — | Hiển thị đúng 8 vai trò RBAC và bảng lịch sử thao tác |

---

## 2. GIAO DIỆN CHUNG, SIDEBAR & NAVBAR

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-UI-01 | P0 | Sidebar hiển thị nguyên chữ | Mở rộng Sidebar, duyệt tất cả mục menu & mục con | — | Không bị cắt `...`, đúng cấu trúc mục con *Danh mục Hàng hóa* gồm **Quản lý hàng hóa** và **Nhập kho hàng hóa** |
| [ ] | TC-UI-02 | P1 | Thu gọn / mở rộng Sidebar | Nhấn nút `<` trên đỉnh Sidebar → F5 tải lại trang | — | Sidebar thu gọn/mở mượt, giữ trạng thái qua `localStorage`, rê chuột hiện tooltip |
| [ ] | TC-UI-03 | P0 | Bỏ thanh tab navbar bị trùng Sidebar | Mở lần lượt `/orders`, `/drawings`, `/manufacturing`, `/inventory`, `/crm/customers`, `/finance`, `/settings`, `/dashboard` | — | **Không** hiện thanh pill chuyển tab trùng lặp ở phía trên |
| [ ] | TC-UI-04 | P0 | Giữ 5 tab nội bộ của `/products` | Mở `/products` | — | Hiện đúng 5 tab ở góc phải trên cùng: **`Danh mục 6`** • **`Loại hàng hóa 94`** • **`Thương hiệu 10`** • **`Nhóm hàng hóa 21`** • **`Hàng hóa 4.798`**, căn giữa chiều dọc |
| [ ] | TC-UI-05 | P1 | Nhãn trạng thái 1 dòng | Kiểm tra badge trạng thái trên `/products`, `/orders`, `/trips`, `/manufacturing` | — | Tất cả badge bằng 100% tiếng Việt, nằm gọn trên **1 dòng** (`whitespace-nowrap`) |

---

## 3. TÍNH NĂNG BẢNG TOÀN HỆ THỐNG (`GlobalTableEnhancer`)

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-TBL-01 | P0 | Căn giữa tiêu đề toàn hệ thống | Mở `/products?tab=HANG_HOA`, `/products?tab=THUONG_HIEU`, `/orders`, `/products/inbound` | — | **100%** thẻ `<th>` tiêu đề cột căn giữa ngang & dọc (`text-align: center`, `vertical-align: middle`) |
| [ ] | TC-TBL-02 | P0 | Kéo rộng/hẹp cột bằng chuột | Trên `/products?tab=HANG_HOA`, rê chuột vào viền phải cột `Tên hàng hóa` → kéo sang phải +60px | — | Hiện vạch xanh teal + con trỏ `col-resize`; cột rộng lên mượt theo chuột |
| [ ] | TC-TBL-03 | P1 | Lưu độ rộng cột sau khi F5 | Sau TC-TBL-02, nhấn `F5` tải lại trang | — | Độ rộng cột vừa kéo được giữ nguyên từ `localStorage` |
| [ ] | TC-TBL-04 | P1 | Nhấn đúp reset độ rộng cột | Nhấn đúp chuột vào viền phải cột đã kéo | — | Cột quay về độ rộng mặc định ban đầu |
| [ ] | TC-TBL-05 | P0 | Lọc & sắp xếp kiểu Excel trên bảng client-side | Mở `/products?tab=THUONG_HIEU` → nhấn biểu tượng phễu ở cột `Tên thương hiệu` → gõ `Cmech` → bấm **Áp dụng** | `Cmech` | Chỉ còn `1/10` dòng; nút phễu chuyển sang màu xanh teal đậm |
| [ ] | TC-TBL-06 | P1 | Tick chọn nhiều giá trị & Sắp xếp `A→Z` / `Z→A` | Mở popover lọc cột `Xuất xứ` hoặc `Số mã hàng` → bấm **Tăng dần / Giảm dần**, thử *Bỏ chọn* & tick 2 mục | — | Dòng sắp xếp đúng thứ tự (số theo giá trị số, chữ theo tiếng Việt); nút **Xóa lọc** hiện lại toàn bộ |
| [ ] | TC-TBL-07 | P1 | Nút đặt lại toàn bộ cột | Mở popover lọc bất kỳ → bấm nút **Cột** | — | Reset độ rộng tất cả cột của bảng về mặc định |
| [ ] | TC-TBL-08 | P1 | Không gắn nhầm vào bảng preview Chat/Word | Mở widget chat AI & xem bảng trong tài liệu Word | — | Bảng preview (`data-no-enhance="true"`) không bị chèn icon phễu lọc hay thanh kéo cột |

---

## 4. QUẢN LÝ HÀNG HÓA (5 TAB POSTGRESQL — 4.798 MÃ / 22.792 MÀU)

**Link:** `http://localhost:3001/products`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-PRD-01 | P0 | Kiểm tra 4 ô KPI tổng quan | Mở `/products?tab=HANG_HOA` | — | Hiện đúng **`4.798 Hàng hóa`** (`6` Danh mục • `94` Loại • `10` Thương hiệu • `21` Nhóm), **`22.792 biến thể`**, tổng giá trị tồn & cảnh báo tồn thấp (`295` mặt hàng) |
| [ ] | TC-PRD-02 | P0 | Bảng vừa khít màn hình laptop, không cuộn ngang | Kiểm tra ở `1440×900` và `1366×768` | — | Đủ 12 cột (*Ảnh → Thao tác*), **không** có thanh cuộn ngang, mặc định **`12` dòng/trang**, không khóa cứng `max-h` |
| [ ] | TC-PRD-03 | P0 | Badge dài cắt gọn bên phải | Kiểm tra cột *Loại hàng*, *Nhóm hàng* | — | Chữ cắt gọn bằng `...` ở **bên phải** (không mất chữ đầu); rê chuột hiện đầy đủ tên qua tooltip |
| [ ] | TC-PRD-04 | P0 | Không còn khung chi tiết biến thể bên dưới bảng | Cuộn xuống hết `/products?tab=HANG_HOA` | — | Kết thúc ngay sau thanh phân trang, toàn trang gọn `900px` |
| [ ] | TC-PRD-05 | P0 | Ảnh thumbnail sản phẩm nhúng Excel | Quan sát cột *Ảnh* | — | Ảnh thật sắc nét tải từ `/uploads/products/*.png` (có icon mặc định nếu mã không có ảnh) |
| [ ] | TC-PRD-06 | P0 | Chuyển trang mượt, **không reload trang** | Nhấn `Sau ›`, `‹ Trước`, trang `3`, `«`, `»` | — | Không tải lại trình duyệt; 12 dòng cũ mờ nhẹ khi chờ API (không chớp trắng/co bảng); khoảng hiển thị đổi đúng (`1–12` → `13–24` → `25–36`) |
| [ ] | TC-PRD-07 | P1 | Đổi số dòng/trang & nhảy nhanh | Đổi dropdown `Mỗi trang` sang `20` / `50`; gõ `42` vào ô `Tới` → bấm **Đi** | `42` | Tổng số trang tự cập nhật đúng; nhảy chính xác tới `Trang 42` |
| [ ] | TC-PRD-08 | P0 | Lọc trực tiếp PostgreSQL ở dòng tiêu đề | Gõ `A010107` vào `Lọc mã...`; xóa rồi lọc `Tên`, chọn `Danh mục`, `Loại`, `Thương hiệu`, `Nhóm`, `≥ SL`, `≥ giá`, `Trạng thái` | `A010107` | Truy vấn thẳng trên **toàn bộ 4.798 mã**; `A010107` trả đúng `1–1 / 1` (*Tay cửa sổ New York (Bạc)*, **`8` màu**); nút **Xóa tất cả bộ lọc** đặt lại sạch |
| [ ] | TC-PRD-09 | P1 | Sắp xếp server-side khi bấm tiêu đề | Nhấn tiêu đề **`Mã hàng`**, **`Tên hàng hóa`**, **`Tồn kho`**, **`Giá bán`** | — | Mũi tên `▲`/`▼` đổi chiều, dữ liệu sắp xếp trên toàn bộ DB PostgreSQL |
| [ ] | TC-PRD-10 | P0 | Chỉ hiện nút Thêm nổi bật của đúng tab đang đứng | Chuyển lần lượt 5 tab | — | Tab *Danh mục* chỉ hiện **+ Thêm Danh mục**; tab *Hàng hóa* chỉ hiện **+ Thêm hàng hóa**, **Xuất trang CSV**, **In A4** |
| [ ] | TC-PRD-11 | P0 | CRUD 4 tab phân loại (`Danh mục`, `Loại`, `Thương hiệu`, `Nhóm`) | Tạo 1 bản ghi thử → sửa tên → kiểm tra tồn tại sau F5 → xóa bản ghi thử | Mã `TH-TEST-01` | Lưu/cập nhật/xóa thành công trong PostgreSQL; số đếm tab trên navbar tự động tăng/giảm |
| [ ] | TC-PRD-12 | P1 | Xuất CSV & In A4 + mở chi tiết dòng | Bấm **Xuất trang CSV**, **In A4**, click 1 dòng hoặc icon mắt | — | Tải CSV UTF-8 đúng tiếng Việt; mở xem trước A4; click dòng mở `/products/new?edit=...` |

---

## 5. FORM THÊM / SỬA HÀNG HÓA (49 MỤC + BIẾN THỂ MÀU + 6 GIÁ KHOÁN)

**Link:** `http://localhost:3001/products/new`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-FORM-01 | P0 | Form 1 trang riêng, bố cục Bento 2 cột gọn | Mở `/products/new` | — | Không mở popup cũ; đủ 7 nhóm (49 mục) + bảng **Biến thể Màu sắc**, tận dụng kín không gian ít khoảng trống |
| [ ] | TC-FORM-02 | P1 | Lọc nhanh từng nhóm mục | Bấm lần lượt `Tất cả`, `1. Cơ bản`, `2. Ảnh/TL`, `3. Kỹ thuật`, `4. Giá/Khoán`, `5. Kho`, `6. NCC`, `7. SX`, `Màu` | — | Chỉ hiển thị đúng nhóm đã chọn, bấm `Tất cả` hiện lại đầy đủ |
| [ ] | TC-FORM-03 | P0 | Tự động tính Trọng lượng (Kg) | Nhập `Dài=6000`, `Rộng=1500`, `Dày=10`, chọn tỷ trọng `7.85` (Thép) → đổi sang `2.70` (Nhôm) | Thép / Nhôm | Tự tính **`706.5` kg** (Thép) và **`243` kg** (Nhôm), cập nhật luôn chuỗi quy đổi `1 Tấm = ... Kg` |
| [ ] | TC-FORM-04 | P0 | Dropdown phân loại lấy thật từ PostgreSQL | Mở dropdown *Loại*, *Danh mục*, *Nhóm*, *Thương hiệu* | — | Đúng `6` Danh mục, `94` Loại, `21` Nhóm, `10` Thương hiệu |
| [ ] | TC-FORM-05 | P0 | Thêm / Sửa / Xóa biến thể màu sắc | Bấm **+ Thêm màu** → nhập 2 màu (giá bán, giá nhập, tồn SL khác nhau) | `Màu đen`, `Màu trắng` | Hiển thị tổng tồn màu ở header; có thể xóa dòng màu (giữ tối thiểu 1 dòng) |
| [ ] | TC-FORM-06 | P0 | Lưu mới hàng hóa vào PostgreSQL | Điền mã `TEST-PRD-001`, tên, 2 màu → bấm **Lưu hàng hóa** → F5 ở `/products` | `TEST-PRD-001` | Chuyển về `/products`, tìm `TEST-PRD-001` ra đúng `2 màu`, tổng tồn = tổng tồn 2 màu; số đếm tab tăng `+1` |
| [ ] | TC-FORM-07 | P0 | Chặn trùng mã SKU | Tạo mới mã đã tồn tại `A010107-01` | `A010107-01` | Backend trả lỗi trùng mã (`ConflictException`), hiện thông báo tiếng Việt |
| [ ] | TC-FORM-08 | P0 | Chỉnh sửa mã thật & dọn bản ghi test | Mở `/products/new?edit=A010107-01` (kiểm tra đủ 8 biến thể màu & ảnh); xóa mã thử `TEST-PRD-001` | `A010107-01` | Hiện đủ 8 màu & dữ liệu gốc; xóa xong DB về đúng `4.798` mã |

---

## 6. NHẬP KHO HÀNG HÓA (ĐỒNG BỘ 2 CHIỀU POSTGRESQL)

**Link:** `http://localhost:3001/products/inbound`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-INB-01 | P0 | Trạng thái trống sạch ban đầu | Mở `/products/inbound` | — | Hiện `0 phiếu`, `Chưa có phiếu nhập kho nào`, không còn phiếu giả |
| [ ] | TC-INB-02 | P0 | Tìm kiếm sống trong 4.798 mã SKU | Bấm **Lập Phiếu Nhập Kho** → gõ `A010107-01` vào dòng *Hàng có sẵn* | `A010107-01` | Dropdown hiện `Tay cửa sổ New York (Bạc)` (`8 màu`) |
| [ ] | TC-INB-03 | P0 | Chọn đúng biến thể màu sắc | Chọn màu `Màu bạc - Silverr 01` → nhập SL = `10` | `+10` | Tự điền đúng giá nhập, ĐVT và tồn hiện tại (`2.120.000`) |
| [ ] | TC-INB-04 | P0 | Thêm dòng hàng hóa **MỚI** trong cùng phiếu | Bấm **+ Thêm hàng MỚI** → nhập SKU `INB-NEW-01`, tên, màu `Trắng`, SL = `5` → **Lưu phiếu nhập kho** | `INB-NEW-01` | Lưu thành công; ở `/products`: `A010107-01` (màu bạc) tăng **`+10`** (`2.120.010`), `INB-NEW-01` được **tạo mới** (`5`) |
| [ ] | TC-INB-05 | P0 | Chỉnh sửa phiếu — tự cộng/trừ chênh lệch | Bấm **Sửa chênh lệch** trên phiếu vừa tạo → đổi `A010107-01` từ `10 → 25`, `INB-NEW-01` từ `5 → 12` → **Lưu chênh lệch** | `+15` / `+7` | Tồn `A010107-01` (màu bạc) thành **`2.120.025`**, `INB-NEW-01` thành **`12`** |
| [ ] | TC-INB-06 | P1 | Sửa phiếu — xóa 1 dòng hàng MỚI | Sửa phiếu → xóa dòng `INB-NEW-01` → lưu | — | `INB-NEW-01` tự bị xóa khỏi `/products` |
| [ ] | TC-INB-07 | P0 | Xóa phiếu nhập — hoàn trả tồn & xóa hàng tạo mới | Tạo lại phiếu có hàng có sẵn + hàng mới → bấm **Xóa & Hoàn kho** → xác nhận | — | Tồn `A010107-01` (màu bạc) hoàn về **`2.120.000`**, hàng mới bị **xóa hẳn**, tổng DB giữ đúng `4.798` mã / `22.792` biến thể |
| [ ] | TC-INB-08 | P1 | Tìm kiếm phiếu nhập & validate | Nhập từ khóa mã phiếu/NCC/SKU/màu; thử lưu phiếu thiếu tên hàng mới | — | Lọc đúng danh sách phiếu; chặn lưu và báo lỗi rõ ràng |

---

## 7. ĐỌC & BÓC TÁCH BẢN VẼ BOSOL AI (GIAO DIỆN GỐC FULL)

**Link:** `http://localhost:3001/drawings` (backend `http://localhost:8001`)

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-BSL-01 | P0 | Giao diện y chang `BOSOL_AI` & chiếm full màn hình | Mở `/drawings` | — | Không có thanh tab navbar thừa; đầy đủ logo *Bosol*, `Home`, `Explore`, `Library 256`, `History`, `3D Orb`, thanh nhập, `qwen2.5:7b`, `+ New Chat`; `0` lỗi JS |
| [ ] | TC-BSL-02 | P0 | Chọn Model Ollama | Bấm dropdown góc trái trên cùng | `qwen2.5:7b`, `qwen3.8:27b`, `qwen2.5vl:7b` | Đổi model thành công, phản ánh đúng model đã cài trong Ollama |
| [ ] | TC-BSL-03 | P0 | Chọn 4 mức độ tư duy (`Hãy suy nghĩ`) | Bấm nút **`Hãy suy nghĩ`** | Mức 1 → Mức 4 | Mở popover 4 mức (*Nhanh / Tiêu chuẩn / Tra cứu sâu / Chuyên gia*), chọn được từng mức |
| [ ] | TC-BSL-04 | P0 | Chat streaming tra cứu Catalogue BOSOL | Gõ câu hỏi tra cứu mã nhôm / uốn vòm → gửi | `"Tra cứu thanh khung bao Xingfa hệ 55"` | Trả lời dạng streaming từng chữ, trích dẫn đúng Catalogue |
| [ ] | TC-BSL-05 | P0 | Đính kèm & bóc tách file PDF bản vẽ CAD thật | Nhấn **`+`** → chọn file `100_BANVE.pdf` hoặc `BV_uốn_vòm_Anh_Tú.pdf` (trong `bosol-drawing-engine/data/uploads/`) → gửi | `100_BANVE.pdf` | Hiển thị preview tệp đính kèm → tiền xử lý xoay/cắt → Qwen2.5-VL đọc và trả bảng bóc tách BOM + nhân công uốn vòm |
| [ ] | TC-BSL-06 | P1 | Nhận diện ảnh mặt cắt nhôm (Visual Matcher) | Đính kèm 1 ảnh mặt cắt → gửi | `.png` / `.jpg` | Khớp đúng top 5 mặt cắt trong `6.979` mẫu, có ảnh minh họa & % tương đồng |
| [ ] | TC-BSL-07 | P1 | Mục `Library` (256 tài liệu) & lọc cấp độ | Nhấn **`Library`** → bấm lọc Cấp 1 / Cấp 2 / Cấp 3 → mở xem trước 1 tài liệu | — | Hiển thị đủ `256` tài liệu, mở modal xem trước ảnh trang mượt |
| [ ] | TC-BSL-08 | P1 | Mục `Explore` & `History` + Tìm kiếm (`Ctrl+K`) | Bấm **`Explore`**, chọn 1 mẫu prompt; kiểm tra **`History`** lưu phiên chat sau F5; đổi tên/xóa 1 phiên thử | — | Phiên chat lưu bền trong `bosol_ai.db`, tìm nhanh hoạt động |
| [ ] | TC-BSL-09 | P2 | Cài đặt `System Prompt` & `Temperature` | Nhấn icon bánh răng → chỉnh temperature `0.2` → **Lưu cấu hình** | — | Lưu thành công, đóng mở lại vẫn giữ giá trị |

---

## 8. ĐỐI CHIẾU BẢN VẼ VỚI KHO SAGO & GỢI Ý MÃ THAY THẾ

**Link:** `http://localhost:3001/drawings/upload` • `/drawings/[id]/review` • `/drawings/engineering-change`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Dữ liệu test | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| [ ] | TC-MAT-01 | P0 | API khớp chính xác SKU + màu (`ENOUGH`) | Gọi `POST /api/v1/catalog/match-drawing-items` | `A010107-01`, màu `bạc`, SL `100` | `EXACT_SKU (100)`, `stockStatus: "ENOUGH"`, tồn `2.120.000 Chiếc`, kèm 4 mã gợi ý cùng loại |
| [ ] | TC-MAT-02 | P0 | API tính thiếu hàng (`PARTIAL`) | Gọi API với SL vượt tồn | `A010107-01`, màu `bạc`, SL `9999999` | `stockStatus: "PARTIAL"`, `shortageQty: 7879999`, kèm gợi ý thay thế |
| [ ] | TC-MAT-03 | P0 | API khớp theo tên tiếng Việt trên toàn bộ 4.798 mã | Không truyền SKU, chỉ truyền tên | `"Bản lề A 10inch"`, SL `50` | `NAME_MATCH (90)` khớp đúng **`A040131-A`** (`540.000 Cặp sẵn có`) |
| [ ] | TC-MAT-04 | P1 | API xử lý mã không tồn tại | SKU `KHONG-TON-TAI-XYZ`, tên `"Đệm chống xệ"` | SL `20` | Gợi ý mã tương tự sẵn kho SAGO (`A080012`...) |
| [ ] | TC-MAT-05 | P0 | Upload bản vẽ trên `/drawings/upload` | Tải `100_BANVE.pdf` → chờ BOSOL bóc tách xong | `100_BANVE.pdf` | Hiện 5 ô KPI (*Tổng dòng / Đủ hàng / Thiếu SL / Hết hàng / Chưa có đúng mã* + dự toán giá kho SAGO) & cột **`Tồn kho & Gợi ý SAGO`** |
| [ ] | TC-MAT-06 | P1 | Bấm mã gợi ý mở thẳng trang hàng hóa | Click 1 thẻ mã gợi ý màu xanh teal trong cột *Tồn kho & Gợi ý SAGO* | — | Điều hướng tới `/products/new?edit=...` đúng mã đó |
| [ ] | TC-MAT-07 | P1 | Xem & duyệt bản vẽ (`/drawings/review`, `/drawings/engineering-change`) | Mở 2 trang | — | Hiển thị BOM, tồn kho, ghi chú thiếu hàng & gợi ý thay thế; không lỗi JS |

---

## 9. QUẢN LÝ ĐƠN HÀNG, BÁO GIÁ, TÁCH/GỘP & CHÍNH SÁCH GIÁ

**Link:** `/orders` • `/orders/create` • `/orders/split-merge` • `/settings/cpq-templates` • `/settings/formula-engine` • `/settings/pricing-policies`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- |
| [ ] | TC-ORD-01 | P0 | Danh sách đơn hàng sạch (không dữ liệu giả) | Mở `/orders` | Không xuất hiện `Coteccons`, `ATAD`, `Đại Dũng` giả; khi chưa có đơn hiện `0` đơn |
| [ ] | TC-ORD-02 | P1 | Lọc & xuất CSV đơn hàng | Thử bộ lọc trạng thái, kênh, tồn kho & nút xuất CSV | Hoạt động mượt, 12 trạng thái bằng tiếng Việt trên 1 dòng |
| [ ] | TC-ORD-03 | P0 | Lập đơn & tách phí chỉnh máy (`/orders/create`) | Thêm 1 mặt hàng gia công SL ít | Tách riêng chi phí chỉnh máy ban đầu |
| [ ] | TC-ORD-04 | P0 | Chặn bán dưới giá vốn | Nhập chiết khấu khiến giá bán < giá vốn | Cảnh báo đỏ và chặn chốt đơn lỗ |
| [ ] | TC-ORD-05 | P0 | Ẩn giá vốn khi in/xuất gửi khách | Bấm xuất báo giá khách hàng | Ẩn hoàn toàn giá vốn và lợi nhuận nội bộ |
| [ ] | TC-ORD-06 | P1 | Tách & Gộp đơn (`/orders/split-merge`) | Mở trang, thử tách 1 đơn thành 2 đợt / gộp 2 đơn | Giao diện rõ ràng, tính tổng đúng |
| [ ] | TC-ORD-07 | P1 | Mẫu bảng tính 4 ngành (`/settings/cpq-templates`) | Chuyển 4 mẫu ngành, thêm 1 cột thông số mới | Cột mới xuất hiện ngay trong bảng |
| [ ] | TC-ORD-08 | P1 | Trình thiết kế công thức (`/settings/formula-engine`) | Đổi tham số đầu vào & chạy thử | Tính ra đúng kết quả theo công thức |
| [ ] | TC-ORD-09 | P1 | Tháp duyệt giá 3 cấp (`/settings/pricing-policies`) | Kiểm tra 3 ngưỡng `≤3%`, `3%–7%`, `>7%` | Hiện rõ cấp duyệt: KD / TP Kinh doanh / Giám đốc |

---

## 10. KHO 2 ĐƠN VỊ, XẾP KỆ, THÉP DƯ & PDA QR

**Link:** `/inventory` • `/inventory/stock` • `/inventory/slotting` • `/inventory/off-cuts` • `/inventory/inbound` • `/inventory/outbound` • `/inventory/stocktaking` • `/inventory/transfers` • `/inventory/costs` • `/inventory/forecast-ai` • `/pda/scan`

| Check | ID | Mức | Chức năng / Đường dẫn | Các bước thực hiện | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- | :--- |
| [ ] | TC-INV-01 | P1 | Tồn kho song song 2 đơn vị | Mở `/inventory` và `/inventory/stock` | Hiển thị rõ số lượng đếm (Cây/Tấm) & Kg + vị trí kệ |
| [ ] | TC-INV-02 | P1 | Cảnh báo lệch cân nhập kho | Mở `/inventory/inbound`, nhập Kg thực tế lệch nhiều so với lý thuyết | Bật cảnh báo lệch số cân |
| [ ] | TC-INV-03 | P1 | Xếp kệ & thép cắt dư | Mở `/inventory/slotting` và `/inventory/off-cuts` | Hiển thị vị trí ô kệ & danh sách phôi dư tái sử dụng |
| [ ] | TC-INV-04 | P2 | Xuất kho, Kiểm kê, Chuyển kho | Mở `/inventory/outbound`, `/stocktaking`, `/transfers` | Render sạch, không lỗi JS, bảng có kéo cột & lọc tiêu đề |
| [ ] | TC-INV-05 | P2 | Chi phí kho & Dự báo AI | Mở `/inventory/costs`, `/inventory/forecast-ai` | Render biểu đồ & bảng bình thường |
| [ ] | TC-INV-06 | P1 | Quét mã QR trên PDA (`/pda/scan`, `/pda/inbound`, `/pda/pick`) | Mở ở viewport điện thoại (`390×844`) | Giao diện cầm tay rõ, nút bấm dễ chạm |

---

## 11. SẢN XUẤT, ĐIỀU ĐỘ MÁY, BẢO TRÌ & KIỂM ĐỊNH CHẤT LƯỢNG

| Check | ID | Mức | Chức năng / Đường dẫn | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- |
| [ ] | TC-MFG-01 | P1 | `/manufacturing` & `/manufacturing/orders` | Bảng lệnh sản xuất rõ ràng, tiêu đề căn giữa, có kéo cột & lọc tiêu đề |
| [ ] | TC-MFG-02 | P1 | `/manufacturing/dispatcher` & `/manufacturing/routing` | Tiến độ máy cắt/chấn/hàn & quy trình công đoạn hiển thị trực quan |
| [ ] | TC-MFG-03 | P1 | `/shopfloor/terminal` | Chữ to, nút bấm cảm ứng lớn cho thợ xưởng |
| [ ] | TC-MFG-04 | P1 | `/quality`, `/quality/co-cq`, `/quality/defects`, `/quality/reports` | Kiểm định, tra cứu CO/CQ, lỗi & báo cáo hoạt động bình thường |
| [ ] | TC-MFG-05 | P2 | `/maintenance` & `/planning` | Trang bảo trì máy/khuôn dập & hoạch định tải sạch, không lỗi JS |

---

## 12. VẬN TẢI, ĐỘI XE, CHẶN XẾP NHẦM XE & POD

| Check | ID | Mức | Chức năng / Đường dẫn | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- |
| [ ] | TC-TRP-01 | P1 | `/trips` | Không bị cắt giao diện ngang; bảng có kéo cột & lọc tiêu đề |
| [ ] | TC-TRP-02 | P0 | `/trips/create` — Chặn xếp nhầm xe thùng ngắn | Chọn hàng dài `6m` + gán xe thùng `4,2m` → cảnh báo & chặn xếp nhầm |
| [ ] | TC-TRP-03 | P1 | `/trips/map-tracking` | Bản đồ lộ trình hiển thị đúng, không lỗi Hydration |
| [ ] | TC-TRP-04 | P1 | `/trips/pod` | Giao diện chụp ảnh & ký nhận điện tử hoạt động |
| [ ] | TC-TRP-05 | P2 | `/trips/reconciliation`, `/fleet/vehicles`, `/fleet/drivers`, `/fleet/tariffs` | Hiển thị đầy đủ danh sách xe, tài xế, bảng cước & đối soát |

---

## 13. CRM, SRM, MUA HÀNG, TÀI CHÍNH & BÁO CÁO

| Check | ID | Mức | Chức năng / Đường dẫn | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- |
| [ ] | TC-ERP-01 | P1 | `/crm/customers` & `/crm/quotes` | Hiển thị sạch (0 khách hàng giả trong DB), form tạo báo giá hoạt động |
| [ ] | TC-ERP-02 | P2 | `/portal/rma`, `/portal/customer`, `/portal/vendor` | Giao diện đổi trả hàng lỗi & cổng đối tác đầy đủ |
| [ ] | TC-ERP-03 | P2 | `/srm`, `/srm/rfq`, `/srm/suppliers` | Đấu thầu chào giá & danh sách nhà cung cấp hoạt động |
| [ ] | TC-ERP-04 | P1 | `/procurement`, `/procurement/requests`, `/orders`, `/contracts`, `/ocr-matching` | Đối chiếu 3 bên (*PO — Phiếu cân — Hóa đơn*) hiển thị rõ ràng |
| [ ] | TC-ERP-05 | P1 | `/finance`, `/finance/scf` | Công nợ, dòng tiền & tài trợ vốn chuỗi cung ứng hiển thị sạch |
| [ ] | TC-ERP-06 | P1 | `/reports`, `/reports/logistics`, `/reports/operations`, `/analytics/esg` | Biểu đồ & báo cáo không lỗi `.toLocaleString()` / Hydration |

---

## 14. TRUNG TÂM ĐIỀU HÀNH, SA BÀN 3D & TRUYỀN THÔNG NỘI BỘ

| Check | ID | Mức | Chức năng / Đường dẫn | Kết quả mong đợi |
| :---: | :--- | :---: | :--- | :--- |
| [ ] | TC-CTL-01 | P1 | `/` — Sa bàn 3D 9 phòng ban | Hiển thị đủ 9 phòng ban, bấm mở bảng thông tin chi tiết, đường sáng đèn luồng đơn hàng |
| [ ] | TC-CTL-02 | P1 | `/dashboard` | KPI tổng quan, bản đồ đội xe, cảnh báo điểm nghẽn render mượt |
| [ ] | TC-CTL-03 | P2 | `/departments` | Danh sách nhân sự, khối lượng & tiến độ từng phòng ban |
| [ ] | TC-CTL-04 | P1 | `/copilot` | Nhập câu hỏi tra cứu đơn/kho nhận được phản hồi |
| [ ] | TC-CTL-05 | P2 | `/chat`, `/notifications`, `/profile` | Gửi tin nhắn nội bộ, xem thông báo & hồ sơ cá nhân |

---

## 15. KIỂM THỬ PHI CHỨC NĂNG (HIỆU NĂNG, RESPONSIVE & CHẤT LƯỢNG)

| Check | ID | Mức | Nội dung kiểm tra | Tiêu chí đạt |
| :---: | :--- | :---: | :--- | :--- |
| [ ] | TC-NFR-01 | P0 | Kiểm tra Console & Hydration | Mở `/products`, `/products/new`, `/products/inbound`, `/drawings`, `/drawings/upload`, `/dashboard` → **`0` lỗi JS/Hydration** (không hiện badge đỏ `1 Issue` ở góc dưới trái) |
| [ ] | TC-NFR-02 | P0 | Responsive laptop `1366×768` & `1440×900` | Bảng `/products` `hasHScroll = false`, thanh phân trang và đủ 12 cột hiển thị gọn trong 1 màn hình |
| [ ] | TC-NFR-03 | P1 | Kiểm tra tốc độ phân trang & lọc trên `4.798` mã | Chuyển trang / lọc cột phản hồi `< 500ms`, không reload trình duyệt |
| [ ] | TC-NFR-04 | P1 | Kiểm tra lưu trữ ảnh & Git | `4.117` ảnh trong `frontend/public/uploads/products/` và dữ liệu thô BOSOL nằm trong `.gitignore`, không đẩy lên Git |
| [ ] | TC-NFR-05 | P1 | Kiểm tra bảo toàn thư mục gốc `BOSOL_AI` | Thư mục `C:\Users\Admin\Desktop\BOSOL_AI` giữ nguyên 100%, không bị chỉnh sửa |

---

## MẪU GHI NHẬN LỖI (BUG LOG)

| Mã lỗi | ID Test Case | Đường dẫn | Mô tả lỗi | Mức độ (P0/P1/P2) | Trạng thái |
| :--- | :--- | :--- | :--- | :---: | :---: |
| BUG-001 | ... | ... | ... | ... | Mở |
| BUG-002 | ... | ... | ... | ... | Mở |
