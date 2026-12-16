# HỒ SƠ NGUỒN DỰ ÁN SAGO ERP 5.0 DÀNH CHO GOOGLE NOTEBOOKLM
**(Tài liệu Nguồn Chuẩn Hóa để Nạp vào NotebookLM tạo Slide Thuyết Trình, Kịch Bản Thuyết Minh & Audio Overview)**

---

## PHẦN 1: HƯỚNG DẪN LIÊN KẾT NHANH VỚI GOOGLE NOTEBOOKLM (30 GIÂY)

1. Truy cập **Google NotebookLM** tại địa chỉ: https://notebooklm.google.com/
2. Bấm nút **"+ Tạo mới" (Create new)** để mở sổ tay dự án mới.
3. Tại cửa sổ **"Thêm nguồn" (Add sources)**, chọn **1 trong 2 cách**:
   - **Cách 1 (Tải tệp lên)**: Kéo thả trực tiếp file `NOTEBOOKLM_HO_SO_NGUON_VA_PROMPT_SLIDE_SAGO.md` và file `PHUONG_AN_KINH_DOANH_VA_GOI_DICH_VU_SAGO.md` trong thư mục `docs/` vào ô tải tệp của NotebookLM.
   - **Cách 2 (Dán văn bản)**: Trên thanh công cụ của file trình chiếu `SLIDE_THUYET_TRINH_SAN_PHAM_COT_LOI_SAGO.html`, bấm nút **"Kết nối NotebookLM"** -> Bấm **"Sao chép Nguồn & Mở NotebookLM"** rồi dán vào mục **"Văn bản đã sao chép" (Copied text)**.
4. Tại ô trò chuyện của NotebookLM, dán một trong các **Câu lệnh (Prompt) tạo Slide** ở Phần 4 bên dưới để NotebookLM sinh kịch bản thuyết trình, câu hỏi phản biện nhà đầu tư hoặc bản thảo Google Slides.

---

## PHẦN 2: DỮ LIỆU CỐT LÕI DỰ ÁN SAGO (NẠP VÀO NGUỒN NOTEBOOKLM)

### 1. Tổng Quan Startup & Tuyên Ngôn Giá Trị (Value Proposition)
- **Tên dự án**: **Nền Tảng Số Hóa Chuỗi Cung Ứng Và Điều Phối Vận Hành Doanh Nghiệp (SAGO)**.
- **Thành viên thực hiện dự án**: **Đinh Thị Huệ Chi** & **Lê Đình Tuấn**.
- **Mô hình**: B2B Industrial SaaS (Phần mềm quản trị sản xuất, báo giá thông minh, kho vận đơn vị kép và bản đồ điều phối 9 phòng ban thời gian thực).
- **Khẩu hiệu chiến lược (Tagline)**: *"Biến 2 Giờ Tính Báo Giá Excel Thành 3 Phút Tự Động — Điều Hành Toàn Bộ 9 Phòng Ban Trên Sa Bàn 3D"*.
- **Phân khúc khách hàng mục tiêu**: Các doanh nghiệp sản xuất và phân phối công nghiệp quy mô vừa và nhỏ (SME) từ **15 đến 300 nhân sự** trong 4 ngành trọng điểm:
  1. Gia công kết cấu thép, tôn cuộn và thép tấm công nghiệp.
  2. Xưởng gia công cơ khí chính xác, cắt Laser CNC, chấn gấp CNC.
  3. Nhà máy sản xuất nhôm kính kiến trúc, cửa vòm, mặt dựng công trình.
  4. Nhà máy sản xuất bao bì công nghiệp, thùng carton, pallet gỗ/nhựa xuất khẩu.
- **3 Chỉ số giá trị định lượng nổi bật**:
  - **Nhanh gấp 40 lần**: Rút ngắn thời gian bóc tách bản vẽ và tính báo giá từ `2 – 4 giờ` trên Excel xuống chỉ còn **`3 phút / đơn hàng`**.
  - **0% Đơn hàng lỗ vốn**: Nhờ cơ chế tự động khóa chặn mọi báo giá thấp hơn giá sàn (giá vốn vật tư + hao hụt + phí cài đặt máy).
  - **72 Giờ vận hành thực tế**: Triển khai hoàn chỉnh cho doanh nghiệp trong **`3 – 7 ngày`** nhờ kiến trúc Customize 4 lớp không cần lập trình (Zero-Code), chi phí chỉ bằng **1/10 ERP ngoại**.

---

### 2. Nỗi Đau Thị Trường (The Problem — Vì Sao Nhà Máy Mất 5%–15% Lợi Nhuận Ròng?)
1. **Nỗi đau 01 — Báo giá thủ công chậm chạp và dễ bán dưới giá vốn**:
   - Mỗi đơn hàng dự án có quy cách kỹ thuật riêng (`Dài x Rộng x Dày`, tỷ trọng riêng, số nhát chấn, số mét cắt Laser).
   - Nhân viên kinh doanh và kỹ thuật phải tính tay trên Excel mất `2 – 4 giờ`, dễ tính sai quy đổi đơn vị kép (`Tấm/Cây <-> Số Kg`) hoặc quên cộng tỷ lệ hao hụt phôi và phí cài đặt máy cố định 1 lần/lô (`Setup Fee`), dẫn đến báo giá lỗ vốn.
2. **Nỗi đau 02 — Hộp đen vận hành giữa 9 phòng ban**:
   - Thông tin đơn hàng bị đứt gãy qua các nhóm chat Zalo và sổ sách giấy tờ giữa: Kinh doanh -> Kỹ thuật -> Giám đốc -> Mua hàng -> Kho vật tư -> Phòng sản xuất -> Nhà máy -> Kho xuất hàng -> Kế toán.
   - Chủ doanh nghiệp không biết đơn hàng nào đang bị nghẽn ở phòng ban nào và ai là người chịu trách nhiệm trực tiếp.
3. **Nỗi đau 03 — Cái bẫy phần mềm truyền thống**:
   - Dùng Excel + Zalo thì miễn phí nhưng dữ liệu phân mảnh, nhân viên nghỉ việc là mất dữ liệu, dễ sửa nhầm công thức.
   - Mua ERP ngoại (SAP, Oracle, Odoo tùy biến sâu) thì tốn từ `500 triệu – 2,5 tỷ VNĐ`, mất `6 – 12 tháng` khảo sát, giao diện phức tạp khiến công nhân xưởng bỏ cuộc, mỗi lần muốn thêm 1 cột thông số mới lại phải thuê IT sửa code.

---

### 3. Ba Trụ Cột Sản Phẩm Đột Phá Của SAGO (Core Product Pillars)

#### Vũ Khí 01: Sa Bàn Điều Hành 3D 9 Phòng Ban Chuẩn An Phú (Digital Twin 3D)
- Thiết kế theo **Sơ đồ lưới hình thoi (Isometric Diamond Grid)** hiển thị trực quan 9 phòng ban cốt lõi kết nối khép kín theo đúng luồng luân chuyển chứng từ từ **Bước 1 đến Bước 9**:
  - `Bước 1`: **Phòng Kinh doanh** (Tiếp nhận yêu cầu, tạo báo giá & đơn hàng).
  - `Bước 2`: **Phòng Kỹ thuật** (Bóc tách bản vẽ CAD/PDF, định mức vật tư BOM).
  - `Bước 3`: **Phòng Giám đốc** (Trung tâm phê duyệt báo giá vượt khung & điều hành).
  - `Bước 4`: **Phòng Mua hàng** (Gộp nhu cầu phôi thiếu để đặt mua nhà cung cấp).
  - `Bước 5`: **Kho & Vật tư** (Kiểm soát tồn kho đơn vị kép Tấm/Cây và Số Kg).
  - `Bước 6`: **Phòng Sản xuất** (Lập kế hoạch điều độ máy cắt, máy chấn, tổ hàn).
  - `Bước 7`: **Nhà máy Sản xuất** (Trái tim gia công tại xưởng, cập nhật tiến độ thời gian thực).
  - `Bước 8`: **Kho Xuất hàng** (Đóng gói thành phẩm, điều phối đội xe giao hàng).
  - `Bước 9`: **Phòng Kế toán** (Đối soát công nợ 3 chiều, xuất hóa đơn & thu hồi dòng tiền).
- **Tính năng độc quyền trên Sa bàn 3D**:
  - Gắn tên **Trưởng phòng (`TP:`)** chịu trách nhiệm trực tiếp trên từng tòa nhà 3D.
  - **Thông báo nổi 5 giây (5s Toast)** ngay trên nóc tòa nhà khi có đơn hàng mới cần duyệt hoặc điểm nghẽn phát sinh, sau đó tự động thu gọn vào **huy hiệu `+1`**.
  - Kho **45 mô hình phòng ban 3D** cho phép doanh nghiệp tự đổi phòng ban và tùy biến theo mô hình thực tế.
  - Bấm vào bất kỳ mã đơn hàng nào để xem **Hành trình đơn hàng 6 bước** sáng đèn trực tiếp trên bản đồ.

#### Vũ Khí 02: Động Cơ Báo Giá & Đơn Hàng Customize 4 Lớp Không Cần Lập Trình (Zero-Code CPQ)
- **Lớp 1 — Cột động 4 tầng (Dynamic Columns)**:
  - Quản lý linh hoạt các thông số kỹ thuật (`Dài`, `Rộng`, `Dày`, `Tỷ trọng`, `Số nhát chấn`, `Mạch cắt Laser`).
  - Cho phép quản trị viên bấm nút **`+ Thêm cột`** để tạo trường thông số mới trên trình duyệt trong **10 giây** mà không cần viết code.
  - Dựng sẵn **4 bộ mẫu ngành chuẩn**: Thép tấm & Kết cấu, Gia công Laser/Chấn CNC, Nhôm kính công trình, Hóa chất & Vật liệu.
- **Lớp 2 — Động cơ công thức & Phòng thử nghiệm (Formula Sandbox)**:
  - Tự động tính diện tích, thể tích và quy đổi đơn vị kép `Tấm/Cây <-> Số Kg` theo tỷ trọng vật liệu.
  - Tách bạch **Phí cài đặt máy cố định 1 lần/lô (`Setup Fee`)** khỏi đơn giá biến đổi theo sản lượng để không bao giờ bị lỗ ở các đơn hàng số lượng ít.
  - Có môi trường **Sandbox** để kiểm thử công thức mới bằng số liệu giả lập trước khi áp dụng toàn công ty.
- **Lớp 3 — Tháp duyệt giá 3 cấp & Chốt chặn bảo vệ lợi nhuận (Profit Guard)**:
  - Bảng giá bậc thang tự động giảm đơn giá theo mốc sản lượng (`< 100kg`, `100 – 500kg`, `500 – 2.000kg`, `>= 2.000kg`).
  - Phân quyền phê duyệt tự động: Chiết khấu `<= 3%` nhân viên kinh doanh tự chốt; chiết khấu `3% – 7%` chuyển Trưởng phòng; chiết khấu `> 7%` chuyển Giám đốc.
  - Tự động **khóa chặn đơn hàng** nếu giá bán thấp hơn giá sàn.
- **Lớp 4 — Mẫu in PDF thông minh tự động ẩn giá vốn**:
  - Màn hình nội bộ hiển thị đầy đủ Giá vốn, Chi phí cài máy và Biên lợi nhuận gộp.
  - Khi bấm xuất file PDF gửi khách hàng, hệ thống **tự động ẩn 100% các cột nhạy cảm (Giá vốn, Lãi gộp)**, chỉ hiển thị quy cách kỹ thuật và thành tiền chuyên nghiệp.

#### Vũ Khí 03: Kho Đơn Vị Kép, Tận Dụng Phôi Dư & Bản Đồ Đội Xe 3D Toàn Cầu
- **Kho Đơn vị kép (Dual-UoM Inventory)**: Kiểm soát đồng thời số lượng vật lý (`Tấm`, `Cuộn`, `Cây`) và khối lượng thực tế (`Kg`, `Tấn`) kết nối cân điện tử, tự động cảnh báo nếu lệch dung sai.
- **Quản lý Kho phôi cắt dư (Remnant Inventory)**: Lưu vết toàn bộ các đầu mẩu thép tấm, thanh nhôm cắt dư còn kích thước tái sử dụng được, giúp nhà máy tiết kiệm `3% – 5%` chi phí nguyên vật liệu mỗi năm.
- **Bản đồ Radar Đội xe 3D Toàn cầu (3D Fleet Radar)**:
  - Giám sát lộ trình vận chuyển nội địa và quốc tế từ cụm nhà máy Việt Nam tới **7 cảng biển lớn trên 5 châu lục** (Los Angeles, Rotterdam, Hamburg, Jebel Ali, Singapore, Tokyo, Sydney).
  - Thuật toán kiểm tra kích thước hàng hóa: Tự động **chặn không cho gán xe tải thùng ngắn** đối với các đơn hàng thép hình/nhôm thanh dài `>= 6m`.
  - Hỗ trợ biên bản bàn giao điện tử (**e-POD**) có chữ ký số và ảnh chụp tại chân công trình.

---

### 4. Quy Mô Thị Trường (TAM – SAM – SOM) & Lợi Thế Cạnh Tranh
- **TAM (Tổng thị trường phần mềm sản xuất & vật liệu tại Việt Nam)**: `120.000+` doanh nghiệp sản xuất, gia công và phân phối vật liệu — tương đương **`18.000 Tỷ VNĐ / năm`**.
- **SAM (Phân khúc mục tiêu quy mô 15 – 300 nhân sự)**: `28.000` nhà máy cơ khí, kết cấu thép, nhôm kính, bao bì, gỗ nội thất cần quản lý đơn vị kép và báo giá theo bản vẽ — tương đương **`3.200 Tỷ VNĐ / năm`**.
- **SOM (Mục tiêu SAGO chiếm lĩnh trong 3 năm đầu)**: `1.000` nhà máy tại các thủ phủ công nghiệp (Bình Dương, Đồng Nai, TP.HCM, Long An, Bắc Ninh, Hải Phòng, Hưng Yên) — đạt **`110 Tỷ VNĐ doanh thu định kỳ hàng năm (ARR)`**, chỉ chiếm `3,5%` thị trường SAM.
- **4 Hào kinh tế (Competitive Moats) giúp SAGO thắng ERP ngoại và Excel**:
  1. **Động cơ công thức ngành không cần code**: Triển khai trong `3 – 7 ngày` thay vì `6 – 12 tháng`.
  2. **Sa bàn 3D 9 Phòng ban trực quan**: Tạo hiệu ứng thị giác mạnh mẽ giúp chốt chủ doanh nghiệp ngay trong 15 phút demo đầu tiên.
  3. **Chi phí hợp lý**: Chỉ từ `3,5 – 7,9 triệu VNĐ/tháng`, hoàn vốn ngay sau `1 – 2 đơn hàng` không bị báo giá sai.
  4. **Độ bám dính cao (High Switching Cost)**: Khi toàn bộ công thức giá, định mức BOM và quy trình 9 phòng ban đã vận hành trên SAGO, tỷ lệ khách hàng rời bỏ (Churn Rate) dưới `5%/năm`.

---

### 5. Mô Hình Kinh Doanh & Bảng Giá 3 Gói Dịch Vụ + 4 Add-ons

| Tiêu chí | Gói 01: SAGO KHỞI ĐẦU | Gói 02: SAGO CHỦ LỰC 3D (Bán chạy nhất) | Gói 03: SAGO TOÀN DIỆN |
| :--- | :--- | :--- | :--- |
| **Đối tượng khách hàng** | Xưởng gia công & đại lý vật liệu (`10 – 35 nhân sự`) | Nhà máy sản xuất tiêu chuẩn (`35 – 150 nhân sự`) | Tập đoàn / Đa nhà máy (`> 150 nhân sự`) |
| **Phí thuê bao tháng** | **3.500.000 VNĐ / tháng** | **7.900.000 VNĐ / tháng** | **16.500.000 VNĐ / tháng** (hoặc mua đứt từ **180.000.000 VNĐ**) |
| **Phí thiết lập 1 lần** | **10.000.000 VNĐ** | **25.000.000 VNĐ** | **60.000.000 VNĐ** |
| **Số lượng tài khoản** | Tối đa `15 tài khoản` | Tối đa `50 tài khoản` | **Không giới hạn tài khoản** |
| **Tính năng trọng tâm** | Báo giá cột động 4 tầng, 12 trạng thái đơn hàng, tháp duyệt giá 3 cấp, khóa giá sàn, in PDF ẩn giá vốn | Đầy đủ Gói Khởi Đầu + **Sa bàn 3D 9 Phòng ban**, Kho đơn vị kép (Tấm & Kg), Kho phôi dư, Điều độ xưởng, Bản đồ đội xe 3D, Đối soát công nợ 3 chiều | Đầy đủ Gói Chủ Lực 3D + Máy chủ riêng, thiết kế Sa bàn 3D độc quyền theo mặt bằng xưởng, kết nối trạm cân điện tử, máy CNC & kế toán MISA/SAP |

- **4 Gói Dịch Vụ Cộng Thêm (Add-ons)**:
  1. **Gói đọc đơn hàng PDF tự động bằng AI**: `900.000 VNĐ / 1.000 trang`.
  2. **Kết nối định vị GPS đội xe giao hàng**: `150.000 VNĐ / xe / tháng`.
  3. **Thiết kế Sa bàn 3D độc quyền theo kiến trúc nhà máy**: `25.000.000 VNĐ / lần`.
  4. **Tích hợp hai chiều với phần mềm kế toán MISA / Fast / SAP**: `15.000.000 VNĐ / lần`.

---

### 6. Chiến Lược Ra Thị Trường (Go-To-Market) & Dự Phóng Tài Chính 12 Tháng
- **Chiến lược bán hàng "Mở Đường 15 Phút — Mở Rộng Tự Nhiên" (Land & Expand)**:
  - **Bước 1 (Demo trực tiếp 15 phút tại xưởng)**: Lấy ngay 1 báo giá Excel phức tạp nhất của khách hàng, dùng SAGO thêm cột thông số mới trong 10 giây, tính giá tự động trong 3 phút và gắn tên 9 Trưởng phòng của khách lên Sa bàn 3D.
  - **Bước 2 (Chạy thử 14 ngày không rủi ro)**: Triển khai trước phân hệ Báo giá & Đơn hàng cho phòng Kinh doanh mà không bắt khách bỏ phần mềm kế toán cũ.
  - **Bước 3 (Nâng cấp toàn nhà máy)**: Mở rộng sang Gói Chủ Lực 3D cho Kho, Xưởng sản xuất và Đội xe sau khi khách hàng thấy rõ hiệu quả khóa chặn đơn lỗ.
- **Dự phóng tài chính Năm 1 (78 khách hàng doanh nghiệp trả phí)**:
  - **Quý 1**: `06 khách hàng mới` (`04 Khởi Đầu`, `02 Chủ Lực 3D`) -> Doanh thu Quý 1 = **`473,2 Triệu VNĐ`**.
  - **Quý 2**: `15 khách hàng mới` (`08 Khởi Đầu`, `06 Chủ Lực 3D`, `01 Toàn Diện`) -> Doanh thu Quý 2 = **`1,480 Tỷ VNĐ`**.
  - **Quý 3**: `24 khách hàng mới` (`12 Khởi Đầu`, `10 Chủ Lực 3D`, `02 Toàn Diện`) -> Doanh thu Quý 3 = **`2,498 Tỷ VNĐ`**.
  - **Quý 4**: `33 khách hàng mới` (`16 Khởi Đầu`, `14 Chủ Lực 3D`, `03 Toàn Diện`) -> Doanh thu Quý 4 = **`3,553 Tỷ VNĐ`**.
  - **Tổng kết Cả Năm 1**: **`78 nhà máy trả phí`** (`40 KH Khởi Đầu`, `32 KH Chủ Lực 3D`, `06 KH Toàn Diện`), Tổng doanh thu đạt **`8,004 Tỷ VNĐ`**.
- **Chỉ số kinh tế đơn vị (Unit Economics)**:
  - Giá trị vòng đời khách hàng bình quân (`LTV` 36 tháng): **`314.200.000 VNĐ`**.
  - Chi phí thu hút 1 khách hàng (`CAC`): **`16.000.000 VNĐ`**.
  - Tỷ lệ **`LTV / CAC = 19,6 lần`** (vượt xa ngưỡng chuẩn `3x` của ngành SaaS).
  - Thời gian thu hồi CAC: **Ngay trong tháng đầu tiên** nhờ phí thiết lập ban đầu (`25.000.000 VNĐ`).
  - Điểm hòa vốn (Break-even): Chỉ cần chốt **`02 hợp đồng mới / tháng`** là đủ nuôi bộ máy 6 nhân sự cốt lõi (`165 triệu VNĐ/tháng`).

---

## PHẦN 3: CẤU TRÚC 10 SLIDE STARTUP PITCH DECK CHUẨN CỦA DỰ ÁN SAGO

### Slide 01: Trang Bìa Giới Thiệu Dự Án & Thành Viên Thực Hiện
- **Tên dự án**: **Nền Tảng Số Hóa Chuỗi Cung Ứng Và Điều Phối Vận Hành Doanh Nghiệp** (Dự án SAGO).
- **Thành viên thực hiện**: **Đinh Thị Huệ Chi** và **Lê Đình Tuấn**.
- **Bố cục**: Trang bìa Presenter Slides nền sáng tối giản, chỉ giới thiệu nổi bật Tên dự án và hai thành viên thực hiện là Đinh Thị Huệ Chi và Lê Đình Tuấn kèm biểu đồ mạng lưới chuỗi cung ứng số hóa.

### Slide 02: Nỗi Đau Thị Trường (The Problem)
- **Tiêu đề**: Vì sao các nhà máy sản xuất đang chảy máu 5% – 15% lợi nhuận ròng mỗi năm?
- **3 Điểm nghẽn thực tế**:
  1. Báo giá thủ công trên Excel mất `2 – 4 giờ`, dễ tính sai quy đổi `Tấm <-> Kg` và quên cộng phí cài máy dẫn đến bán lỗ.
  2. Hộp đen vận hành 9 phòng ban qua Zalo/giấy tờ khiến Giám đốc mù tiến độ.
  3. Phần mềm truyền thống bất lực: Excel dễ sai, ERP ngoại tốn hàng tỷ đồng và mất `6 – 12 tháng` triển khai.

### Slide 03: Giải Pháp Đột Phá Của SAGO (The Solution)
- **Tiêu đề**: SAGO chuyển hóa toàn bộ nhà máy chỉ bằng 3 cơ chế tự động hóa.
- **3 Cầu nối chuyển đổi**:
  1. *Báo giá chậm & lỗ* -> Đọc đơn PDF tự động + Quy đổi `Tấm <-> Kg` + Khóa giá sàn -> **3 Phút / Đơn (Bảo vệ 100% biên lãi)**.
  2. *Mù tiến độ 9 phòng* -> Sa bàn 3D 9 phòng ban + Thông báo điểm nghẽn `+1` -> **3 Giây nhìn thấu toàn chuỗi**.
  3. *Phần mềm cứng nhắc* -> Kiến trúc Customize 4 lớp tự thêm cột trong 10 giây -> **3 Ngày vận hành ngay lập tức**.

### Slide 04: Sản Phẩm Mũi Nhọn 01 — Sa Bàn Điều Hành 3D 9 Phòng Ban Chuẩn An Phú
- **Tiêu đề**: Sơ đồ lưới hình thoi 9 phòng ban 3D thời gian thực.
- **Điểm nhấn sản phẩm**:
  - Chuỗi 9 phòng ban khép kín: `1.Kinh doanh -> 2.Kỹ thuật -> 3.Giám đốc -> 4.Mua hàng -> 5.Kho & Vật tư -> 6.Phòng Sản xuất -> 7.Nhà máy Sản xuất -> 8.Kho Xuất hàng -> 9.Kế toán`.
  - Thông báo nổi `5 giây` trên nóc tòa nhà và huy hiệu việc phát sinh `+1`.
  - Gắn tên Trưởng phòng (`TP:`) và tùy chọn từ kho `45 mô hình phòng ban 3D`.

### Slide 05: Sản Phẩm Mũi Nhọn 02 — Động Cơ Customize 4 Lớp Không Cần Lập Trình
- **Tiêu đề**: Thích ứng mọi ngành sản xuất trong 15 phút & khóa chặn 100% đơn lỗ vốn.
- **4 Lớp kiến trúc**:
  - Lớp 1: Cột động 4 tầng (Tự thêm cột mới trong 10 giây, dựng sẵn 4 mẫu ngành).
  - Lớp 2: Công thức & Sandbox (Quy đổi `Tấm/Cây <-> Kg`, tách phí cài máy 1 lần/lô).
  - Lớp 3: Tháp duyệt giá 3 cấp (Nhân viên `<= 3%`, Trưởng phòng/Giám đốc `> 3%`, khóa đơn dưới giá sàn).
  - Lớp 4: Mẫu in PDF tự động ẩn `100%` giá vốn khi gửi khách hàng.

### Slide 06: Sản Phẩm Mũi Nhọn 03 — Kho Đơn Vị Kép, Phôi Dư & Bản Đồ Đội Xe 3D Toàn Cầu
- **Tiêu đề**: Kiểm soát từng Kg thép tồn kho & giám sát đội xe giao hàng 5 châu lục.
- **Điểm nhấn sản phẩm**:
  - Radar đội xe 3D kết nối từ cụm nhà máy Việt Nam đi 7 cảng quốc tế (Rotterdam, Hamburg, Jebel Ali, Singapore, Tokyo, Sydney, Los Angeles).
  - Kho đơn vị kép đối soát `Tấm/Cây` và `Số Kg` cân điện tử.
  - Kho phôi cắt dư tái sử dụng tiết kiệm `5%` vật tư; tự động chặn xe thùng ngắn cho đơn thép/nhôm dài `>= 6m`.

### Slide 07: Quy Mô Thị Trường (`TAM -> SAM -> SOM`) & 4 Ngành Mục Tiêu
- **Tiêu đề**: Thị trường ngách 3.200 Tỷ VNĐ đang bị bỏ trống tại các khu công nghiệp.
- **Phễu thị trường**:
  - `TAM`: `18.000 Tỷ/năm` (`120.000+` doanh nghiệp sản xuất & vật liệu VN).
  - `SAM`: `3.200 Tỷ/năm` (`28.000` nhà máy cơ khí, thép, nhôm kính, bao bì quy mô 15–300 nhân sự).
  - `SOM`: `110 Tỷ ARR` (`1.000` nhà máy trọng điểm trong 3 năm đầu — chiếm `3,5%` SAM).

### Slide 08: Lợi Thế Cạnh Tranh & Ma Trận Đối Thủ (Competitive Matrix)
- **Tiêu đề**: Vì sao khách hàng chọn SAGO thay vì Excel hoặc ERP truyền thống?
- **Bảng đối chiếu 6 tiêu chí sống còn**: Thời gian triển khai (`3 – 7 ngày`), Tự thêm cột (`10 giây không cần IT`), Kho đơn vị kép (`Tấm <-> Kg`), Chốt chặn khóa đơn dưới giá vốn (`Tự động ngay lúc báo giá`), Tầm nhìn Giám đốc (`Sa bàn 3D 9 phòng`), Chi phí đầu tư (`Chỉ từ 3,5 – 7,9 triệu/tháng`).

### Slide 09: Mô Hình Kinh Doanh & Bảng Giá 3 Gói Dịch Vụ
- **Tiêu đề**: 3 Gói phần mềm cốt lõi & 4 dòng doanh thu mở rộng bền vững.
- **3 Gói chính**:
  - `SAGO Khởi Đầu`: `3.500.000 VNĐ/tháng` (+ `10 triệu` thiết lập, 15 tài khoản).
  - `SAGO Chủ Lực 3D` (Bán chạy nhất): `7.900.000 VNĐ/tháng` (+ `25 triệu` thiết lập, 50 tài khoản).
  - `SAGO Toàn Diện`: `16.500.000 VNĐ/tháng` hoặc mua đứt từ `180.000.000 VNĐ`.
- **4 Add-ons**: Đọc PDF tự động (`900.000đ`), GPS đội xe (`150.000đ/xe`), Dựng Sa bàn 3D riêng (`25 triệu`), Tích hợp MISA/SAP (`15 triệu`).

### Slide 10: Chiến Lược Bán Hàng & Dự Phóng Tài Chính 12 Tháng
- **Tiêu đề**: Chiến lược "Mở Đường 15 Phút" & Lộ trình đạt 8,0 Tỷ doanh thu năm đầu tiên.
- **Lộ trình 4 quý Năm 1**: Quý 1 (`473 Triệu`) -> Quý 2 (`1,48 Tỷ`) -> Quý 3 (`2,50 Tỷ`) -> Quý 4 (`3,55 Tỷ`) = **Cả năm `8,004 Tỷ VNĐ`** (`78 nhà máy trả phí`).
- **Chỉ số tài chính**: `LTV/CAC = 19,6x`, Biên lợi nhuận gộp `78%`, Hòa vốn chỉ với `02 hợp đồng/tháng`, Lãi ròng `50%` từ tháng thứ 3.

---

## PHẦN 4: BỘ CÂU LỆNH (PROMPTS) DÙNG TRỰC TIẾP TRONG NOTEBOOKLM

### Câu lệnh 1: Tạo Bộ Presenter Slides Chuẩn Startup Pitch Deck (Khuyên dùng)
> "Định dạng phải là presenter slides, tập trung vào trình bày về nền tảng số hoá chuỗi cung ứng và điều phối vận hành doanh nghiệp thực hiện bởi Đinh Thị Huệ Chi và Lê Đình Tuấn, bao gồm thực trạng khó khăn, tính năng cốt lõi, tính mới sáng tạo và phương án kinh doanh. Trình bày theo văn phong phong cách pitch deck startup hiện đại, màu nền sáng sủa, tối giản văn bản và ưu tiên biểu đồ, hình ảnh minh họa trực quan. Bằng tiếng Việt."

### Câu lệnh 2: Tạo Kịch Bản Podcast / Audio Overview Giới Thiệu Sản Phẩm SAGO
> "Hãy đóng vai 2 chuyên gia công nghệ sản xuất trao đổi sôi nổi bằng tiếng Việt về dự án SAGO ERP 5.0. Tập trung phân tích vì sao các nhà máy cơ khí, thép và nhôm kính tại Việt Nam thường bị bán lỗ khi tính giá bằng Excel, và cách 3 vũ khí của SAGO (Sa bàn 3D 9 phòng ban chuẩn An Phú, Động cơ Customize 4 lớp không cần code, Kho đơn vị kép Tấm <-> Kg) giúp chủ doanh nghiệp khóa chặn 100% đơn lỗ vốn chỉ sau 3 ngày triển khai."

### Câu lệnh 3: Tạo Bộ 10 Câu Hỏi Phản Biện Khó Nhất Từ Nhà Đầu Tư & Chủ Nhà Máy (Q&A)
> "Dựa trên hồ sơ kinh doanh và sản phẩm của SAGO, hãy liệt kê 10 câu hỏi hóc búa nhất mà Quỹ đầu tư mạo hiểm (VC) và Giám đốc các nhà máy cơ khí/thép thường đặt ra (ví dụ: công nhân lớn tuổi có dùng được không, khác gì Odoo/MISA, bảo mật giá vốn thế nào), kèm theo câu trả lời sắc bén có số liệu chứng minh từ tài liệu."

