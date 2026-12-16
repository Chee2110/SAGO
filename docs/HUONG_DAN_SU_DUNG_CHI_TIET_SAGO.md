# TÀI LIỆU HƯỚNG DẪN SỬ DỤNG & LOGIC LIÊN THÔNG HỆ THỐNG SAGO ERP/MES/WMS/TMS (v2.2)

**Phiên bản giao diện:** Classic Royal Heritage 3D (Kem Ngà Alabaster • Vàng Champagne Đồng Cổ • Xanh Navy Hoàng Gia)

**Địa chỉ truy cập Frontend:** `http://localhost:3001`

**Địa chỉ truy cập Backend API:** `http://localhost:4000/api/v1`

---

## PHẦN I. SƠ ĐỒ TỔNG THỂ LUỒNG DỮ LIỆU LIÊN THÔNG (CÁI GÌ NỐI VỚI CÁI GÌ?)

Hệ thống SAGO không hoạt động rời rạc từng trang mà vận hành theo **Chuỗi Giá Trị Khép Kín 9 Phòng Ban**.

Khi bạn nhập dữ liệu ở một màn hình, hệ thống sẽ tự động kích hoạt dữ liệu ở các màn hình kế tiếp theo sơ đồ dưới đây:

```mermaid
flowchart TD
    CFG["1. CẤU HÌNH HỆ THỐNG (/settings)<br/>Khai báo Công thức AST, Bảng giá Bậc thang, Master SKU Dual UoM"]
    CRM["2. KHÁCH HÀNG & BÁO GIÁ CPQ (/crm/quotes)<br/>Tạo Báo giá ➔ Kiểm tra Hạn mức Công nợ CRM"]
    ORD["3. LÊN ĐƠN HÀNG AI PO (/orders/create)<br/>Bóc tách PDF/Excel ➔ Tính giá 8 Khu vực (A1-A8) ➔ Lưu Đơn SO"]
    CAD["4. KỸ THUẬT & BẢN VẼ CAD (/drawings)<br/>Bóc tách BOM Vật tư ➔ Phê duyệt bản vẽ Dual-Screen"]
    MES["5. SẢN XUẤT MES & QC (/manufacturing & /quality)<br/>Sinh Lệnh sản xuất MO ➔ Lịch Gantt ➔ Chấm công Tablet Xưởng ➔ Cấp chứng chỉ CO/CQ"]
    WMS["6. KHO VẬN WMS & MUA HÀNG (/inventory & /procurement)<br/>Thiếu hàng thì sinh PR/PO Mua hàng ➔ Đủ hàng thì Nhập GRN & Xuất Pick-list Dual UoM"]
    TMS["7. ĐIỀU ĐỘ ĐỘI XE TMS (/trips)<br/>Gom đơn lập Chuyến xe ➔ Giám sát GPS ➔ Ký nhận e-POD & Thu hộ COD"]
    FIN["8. TÀI CHÍNH & CONTROL TOWER (/finance & /)<br/>Đối soát 3 Chiều OCR ➔ Ghi nhận Công nợ/Dòng tiền ➔ Cập nhật Bản đồ 3D 9 Phòng ban"]

    CFG --> CRM
    CFG --> ORD
    CRM --> ORD
    ORD --> CAD
    CAD --> MES
    ORD --> WMS
    MES --> WMS
    WMS --> TMS
    TMS --> FIN
```

### Bảng Tóm tắt Liên thông Đầu vào ➔ Đầu ra Toàn Hệ thống

- **Khai báo Vật tư & Quy đổi Kép tại `/settings/items`**:
  - **Nối với:** Màn hình Lên đơn (`/orders/create`), Màn hình Tồn kho (`/inventory/stock`), và Màn hình Đề xuất Mua hàng (`/procurement/requests`).
  - **Hiển thị gì:** Khi chọn mã SKU ở đơn hàng hoặc kho, hệ thống tự động nhân hệ số quy đổi từ **Đơn vị chuẩn (Cây/Tấm)** sang **Đơn vị tính tiền (Kg)**.

- **Khai báo Mẫu bảng tính & Công thức tại `/settings/cpq-templates` và `/settings/formula-engine`**:
  - **Nối với:** Khu vực A3 (Bảng tính CPQ 4 Ngành) trong màn hình Lên đơn (`/orders/create`) và Tạo Báo giá (`/crm/quotes/create`).
  - **Hiển thị gì:** Tự động đổi các cột nhập kích thước (Dài, Rộng, Dày, Tỷ trọng) và tự tính Khối lượng cùng Thành tiền.

- **Khai báo Chính sách giá & Bậc thang tại `/settings/pricing-policies`**:
  - **Nối với:** Khu vực A3, A5, A7 trong màn hình Lên đơn (`/orders/create`).
  - **Hiển thị gì:** Tự động áp mức chiết khấu theo số lượng đặt và bật cảnh báo đỏ nếu nhân viên Sales giảm giá vượt trần cho phép.

- **Tạo mới hoặc Duyệt Đơn hàng tại `/orders/create` và `/orders`**:
  - **Nối với:** Danh sách Đơn hàng (`/orders`), Bản đồ 3D Trung tâm (`/`), Kế hoạch Sản xuất (`/planning`), Soạn hàng Xuất kho (`/inventory/outbound`), và Gom chuyến xe (`/trips/create`).
  - **Hiển thị gì:** Đơn hàng mới lập tức xuất hiện ở bảng `/orders`, cộng thêm 1 đơn vào khối **Phòng Kinh Doanh** trên Bản đồ 3D (`/`), đồng thời đẩy nhu cầu vật tư sang Kho và Xưởng.

- **Phát hành Lệnh sản xuất (MO) tại `/manufacturing/orders`**:
  - **Nối với:** Bảng Điều độ Gantt (`/manufacturing/dispatcher`), Trạm Tablet Thợ Xưởng (`/shopfloor/terminal`), và Kiểm định Chất lượng (`/quality`).
  - **Hiển thị gì:** Máy CNC/Laser hiển thị thanh tiến độ trên biểu đồ Gantt; màn hình Tablet của công nhân dưới xưởng hiện nút **Bắt đầu ca / Báo cáo phế phẩm**; phòng QC nhận yêu cầu kiểm tra lô hàng.

- **Tạo Phiếu Nhập kho (GRN) tại `/inventory/inbound` hoặc PDA (`/pda/inbound`)**:
  - **Nối với:** Bảng Tồn kho Kép (`/inventory/stock`), Sơ đồ Kệ 2D/3D (`/inventory/slotting`), và Đối soát 3 Chiều (`/procurement/ocr-matching`).
  - **Hiển thị gì:** Số lượng Cây/Tấm và số Kg khả dụng tăng lên ngay lập tức tại ô kệ tương ứng; trạng thái PO mua hàng chuyển sang **Đã nhận hàng**.

- **Lập Chuyến xe Giao hàng tại `/trips/create` và Xác nhận POD tại `/trips/pod`**:
  - **Nối với:** Bản đồ Radar GPS (`/trips/map-tracking`), Đối soát COD (`/trips/reconciliation`), và Quản lý Thu - Chi (`/finance`).
  - **Hiển thị gì:** Xe tải hiển thị vị trí di chuyển trên bản đồ GPS; khi tài xế chụp ảnh POD hoàn tất, đơn hàng chuyển sang trạng thái **COMPLETED (Hoàn tất)** và sinh phiếu thu công nợ tại `/finance`.

---

## PHẦN II. HƯỚNG DẪN CHI TIẾT TỪNG PHÂN HỆ & LOGIC NHẬP LIỆU

---

### PHÂN HỆ 1: TRUNG TÂM ĐIỀU HÀNH & BẢN ĐỒ 3D 9 PHÒNG BAN

![Trung tâm Điều hành & Bản đồ 3D 9 Phòng ban](screenshots/guide_01_3d_campus.png)

#### 1.1. Màn hình Bản đồ Điều hành Nhà máy 3D (`/` — [`page.tsx`](frontend/src/app/page.tsx))

**Mục đích:**
- Giám sát trực quan toàn bộ 9 phòng ban cốt lõi của doanh nghiệp theo thời gian thực trên mô hình Digital Twin 3D.

**Các thao tác người dùng có thể thực hiện (Nhập / Bấm ở đâu?):**
- **Thao tác 1:** Nhấn giữ chuột trái vào không gian bản đồ 3D và kéo để xoay/di chuyển góc nhìn, hoặc bấm cụm nút **`+` / `-` / Đặt lại góc nhìn** ở góc dưới bên trái bản đồ.
- **Thao tác 2:** Bấm trực tiếp vào bất kỳ tòa nhà phòng ban nào trong 9 phòng ban trên bản đồ 3D (ví dụ: *Phòng Kinh Doanh*, *Nhà Máy Sản Xuất*, *Kho Vận & Logistics*, *Phòng Kế Toán*, *Phòng Kỹ Thuật BOM*, *Phòng QA/QC*, *Phòng Mua Hàng*, *Phòng Bảo Trì*, *Ban Giám Đốc*).
- **Thao tác 3:** Bấm nút chuyển đổi chế độ xem trên thanh công cụ góc phải màn hình để đổi giữa **Chế độ Bản đồ 3D** và **Chế độ Luồng Đơn Hàng**.

**Logic xử lý & Kết quả hiển thị (Hiển thị cái gì?):**
- Khi bấm vào **1 tòa nhà phòng ban**:
  - Hệ thống mở ngay **Ngăn kéo Chi tiết Phòng ban (Slide-over Drawer)** ở bên phải màn hình.
  - Hiển thị danh sách nhân sự trực thuộc phòng ban đó.
  - Hiển thị các chỉ số KPI thời gian thực (Số đơn đang xử lý, Tỷ lệ đúng hạn SLA, Cảnh báo tồn đọng).
  - Hiển thị các nút điều hướng nhanh để nhảy thẳng tới phân hệ nghiệp vụ của phòng ban đó.
- Khi có đơn hàng bị trễ SLA hoặc máy móc gặp sự cố tại `/maintenance`:
  - Tòa nhà tương ứng trên bản đồ 3D sẽ tự động bật **Hiệu ứng Cảnh báo Đỏ** để Giám đốc nhận biết ngay lập tức.

---

#### 1.2. Màn hình Control Tower 360° (`/dashboard` — [`dashboard/page.tsx`](frontend/src/app/dashboard/page.tsx))

**Mục đích:**
- Bảng điều khiển tổng hợp KPI toàn công ty dành cho Ban Giám Đốc (Doanh thu, OTIF, OEE Nhà máy, Giá trị Tồn kho, Dòng tiền).

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Chọn bộ lọc Kỳ báo cáo (Hôm nay / Tuần này / Tháng này / Quý này):**
  - Toàn bộ 4 thẻ KPI tổng quan và biểu đồ doanh thu – chi phí sẽ tự động tính toán lại theo kỳ được chọn.
- **Bấm nút `Xuất CSV`:**
  - Tải về máy tính file bảng tính Excel (`.csv` chuẩn UTF-8 Tiếng Việt) chứa toàn bộ chỉ số KPI điều hành.
- **Bấm nút `In Báo Cáo A4`:**
  - Mở cửa sổ in chuẩn khổ giấy A4 có sẵn Quốc hiệu, Tiêu đề Công ty SAGO, bảng tổng hợp KPI và 3 ô chữ ký (Người lập biểu – Kế toán trưởng – Tổng Giám Đốc).

---

#### 1.3. Màn hình Sơ đồ 9 Phòng ban (`/departments` — [`departments/page.tsx`](frontend/src/app/departments/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Nhập từ khóa vào ô Tìm kiếm phòng ban hoặc chọn Bộ lọc trạng thái:**
  - Lọc danh sách các phòng ban đang hoạt động hoặc đang có cảnh báo SLA.
- **Bấm vào thẻ của 1 Phòng ban:**
  - Mở bảng chi tiết định biên nhân sự, trưởng bộ phận, danh sách công việc đang chạy và liên kết sang trang nghiệp vụ tương ứng.

---

#### 1.4. Màn hình Trợ lý AI Copilot Điều hành (`/copilot` — [`copilot/page.tsx`](frontend/src/app/copilot/page.tsx)) & Chat Nội bộ (`/chat` — [`chat/page.tsx`](frontend/src/app/chat/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/copilot` — Nhập câu hỏi tiếng Việt vào ô chat AI (hoặc bấm vào các câu hỏi gợi ý sẵn):**
  - Ví dụ nhập: *"Kiểm tra các đơn hàng có nguy cơ trễ hạn tuần này"* hoặc *"Tồn kho thép tấm SS400 còn bao nhiêu?"*.
  - Hệ thống gửi truy vấn xuống API AI Copilot, phân tích dữ liệu đơn hàng/tồn kho và trả về câu trả lời kèm bảng số liệu trích xuất trực tiếp.
- **Tại `/chat` — Chọn kênh phòng ban (Kênh Kinh Doanh, Kênh Xưởng, Kênh Kho) và nhập tin nhắn + gắn thẻ `@Mã_Đơn_Hàng`:**
  - Tin nhắn hiển thị ngay lập tức trong luồng trao đổi nội bộ của phòng ban đó để phối hợp xử lý đơn gấp.

---

### PHÂN HỆ 2: QUẢN LÝ ĐƠN HÀNG & BÓC TÁCH AI PO (8 KHU VỰC A1 ➔ A8)

![Màn hình Lên Đơn Hàng AI PO & 8 Khu vực A1-A8](screenshots/guide_02_orders_cpq.png)

#### 2.1. Màn hình Lên Đơn CPQ 8 Khu vực & Đọc PO AI (`/orders/create` — [`orders/create/page.tsx`](frontend/src/app/orders/create/page.tsx))

Đây là màn hình trung tâm quan trọng nhất của bộ phận Kinh doanh (Sales), được thiết kế chuẩn **8 Khu vực từ A1 đến A8**.

**Chi tiết từng khu vực: Nhập cái gì ➔ Nối với đâu ➔ Hiển thị cái gì?**

- **Khu vực A1 (Bóc tách AI PO từ file PDF/Ảnh/Excel):**
  - **Nhập gì:** Bấm nút **`Tải file PO Khách hàng`** hoặc bấm **`Chạy AI Bóc tách PO Mẫu`**.
  - **Logic xử lý:** AI OCR quét nội dung chứng từ đặt hàng của khách, tự động nhận diện Tên khách hàng, Mã số thuế, Địa chỉ giao, và từng dòng quy cách hàng hóa.
  - **Hiển thị gì:** Tự động điền toàn bộ thông tin vào Khu vực A2 (Khách hàng) và đổ các dòng hàng hóa xuống Khu vực A3 (Bảng tính CPQ) kèm nhãn độ tin cậy AI (`98% Khớp`).

- **Khu vực A2 (Thông tin Khách hàng, Địa chỉ giao & Kiểm tra Công nợ tự động):**
  - **Nhập gì:** Chọn **Khách hàng B2B** từ danh sách sổ xuống, chọn **Kho xuất hàng**, **Ngày giao cam kết (SLA)** và **Điều khoản thanh toán**.
  - **Logic nối với `/crm/customers` và `/finance`:** Ngay khi chọn Khách hàng, hệ thống tự động lấy **Hạn mức tín dụng (Credit Limit)** và **Dư nợ hiện tại (Current Debt)** của khách đó.
  - **Hiển thị gì:**
    - Hiển thị thanh tiến độ Hạn mức công nợ ngay bên cạnh tên khách hàng.
    - Nếu `Dư nợ hiện tại + Giá trị đơn đang nhập > Hạn mức tín dụng`, hệ thống lập tức bật **Cảnh báo Vượt Hạn Mức Công Nợ** và chuyển nút gửi đơn sang chế độ **Yêu cầu Giám đốc phê duyệt ngoại lệ ( Khu vực A7 )**.

- **Khu vực A3 (Bảng tính CPQ Động 4 Ngành & Quy đổi Dual UoM):**
  - **Nhập gì:**
    - Bước 1: Chọn **Ngành hàng CPQ** ở thanh chuyển ngành (*Thép & Kim loại*, *Kính cường lực*, *Gỗ & Nội thất*, hoặc *Vật liệu xây dựng*).
    - Bước 2: Trên từng dòng hàng, nhập **Số lượng (Cây/Tấm)**, **Chiều dài (mm)**, **Chiều rộng (mm)**, **Độ dày (mm)** và **Đơn giá / Kg**.
  - **Logic nối với `/settings/cpq-templates` và `/settings/formula-engine`:**
    - Hệ thống áp dụng công thức vật lý (ví dụ ngành Thép: $\text{Khối lượng (Kg)} = \frac{\text{Dài} \times \text{Rộng} \times \text{Dày} \times 7.85}{10^6} \times \text{Số lượng}$).
    - Đồng thời kiểm tra tồn kho khả dụng (ATP) từ `/inventory/stock`.
  - **Hiển thị gì:**
    - Cột **Khối lượng quy đổi (Kg)** và cột **Thành tiền (VNĐ)** tự động nhảy số tức thì khi bạn gõ từng con số.
    - Cột **Trạng thái Tồn kho (ATP)** hiển thị nhãn xanh `Đủ hàng giao ngay` hoặc nhãn vàng `Thiếu phôi - Cần cắt/sản xuất`.

- **Khu vực A4 (Dịch vụ Gia công & Phụ phí Kỹ thuật):**
  - **Nhập gì:** Tích chọn các dịch vụ đi kèm như *Cắt Laser CNC theo bản vẽ*, *Chấn dập định hình*, *Mạ kẽm nhúng nóng*, hoặc *Đóng kiện gỗ xuất khẩu*.
  - **Hiển thị gì:** Cộng tự động chi phí gia công vào tổng giá trị đơn hàng và tự động đánh dấu đơn hàng này **Cần qua Trạm Sản xuất MES (`/manufacturing`)**.

- **Khu vực A5 (Chiết khấu, Thuế VAT & Phân tích Biên lợi nhuận Margin):**
  - **Nhập gì:** Nhập `% Chiết khấu thương mại` và chọn mức `Thuế GTGT (8% hoặc 10%)`.
  - **Logic nối với `/settings/pricing-policies`:** Hệ thống lấy Giá vốn chuẩn trừ đi Giá bán sau chiết khấu để tính `% Biên lợi nhuận gộp (Gross Margin)`.
  - **Hiển thị gì:** Nếu `% Margin` thấp hơn ngưỡng sàn của công ty (ví dụ `< 12%`), hệ thống đổi màu chỉ số Margin sang màu Đỏ và kích hoạt luồng trình duyệt ở Khu vực A7.

- **Khu vực A6 (Điều phối Giao nhận & Ước tính Tải trọng Xe TMS):**
  - **Nhập gì:** Chọn phương thức giao (*Đội xe SAGO giao tận chân công trình*, *Thuê xe 3PL*, hoặc *Khách tự đến kho lấy*).
  - **Logic nối với `/fleet/vehicles` và `/fleet/tariffs`:** Dựa trên Tổng khối lượng (Kg) và Chiều dài cây thép (ví dụ dài 6m hoặc 12m), hệ thống tự động gợi ý loại xe phù hợp (Xe cẩu 5 tấn, Đầu kéo rơ-moóc 15 tấn) và tính phí vận chuyển dự kiến.

- **Khu vực A7 (Ma trận Phê duyệt Tự động — Approval Matrix):**
  - **Hiển thị gì:** Tự động hiển thị trạng thái phê duyệt:
    - Nếu đơn **Đúng chuẩn giá & Trong hạn mức công nợ**: Hiển thị nhãn xanh `Tự động duyệt — Cho phép phát hành ngay`.
    - Nếu đơn **Vượt hạn mức nợ hoặc Giảm giá sâu**: Hiển thị luồng trình ký `Cần Trưởng phòng Sales / Kế toán trưởng phê duyệt`.

- **Khu vực A8 (Thanh Tổng kết & Nút Phát hành Đơn hàng):**
  - **Nhập gì:** Bấm nút **`Lưu Nháp`** hoặc **`Phát Hành Đơn Hàng (POST API)`**.
  - **Logic nối với Backend (`POST /api/v1/orders`):** Lưu đơn hàng vào Cơ sở dữ liệu PostgreSQL.
  - **Hiển thị gì:** Thông báo tạo đơn thành công kèm Mã đơn hàng (ví dụ `SO-2026-089`) và tự động chuyển sang danh sách đơn hàng `/orders`.

---

#### 2.2. Màn hình Danh sách Đơn hàng (`/orders` — [`orders/page.tsx`](frontend/src/app/orders/page.tsx)) & Chi tiết Đơn hàng (`/orders/[id]` — [`orders/[id]/page.tsx`](frontend/src/app/orders/[id]/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Chọn Tab trạng thái (Tất cả, Chờ duyệt, Đang sản xuất, Đang soạn kho, Đang giao, Hoàn tất):**
  - Bảng dữ liệu lọc ngay các đơn hàng thuộc bước tương ứng trong vòng đời 12 trạng thái.
- **Gõ mã đơn hoặc tên khách vào ô Tìm kiếm:**
  - Lọc tức thì dòng đơn hàng cần tìm.
- **Bấm vào 1 dòng đơn hàng bất kỳ:**
  - Chuyển sang màn hình `/orders/[id]` hiển thị đầy đủ: Timeline 12 bước thời gian thực, Danh sách mặt hàng Dual UoM (Cây/Tấm & Kg), Lịch sử xuất kho, Vị trí xe giao hàng và Chứng từ hóa đơn.

---

#### 2.3. Màn hình Tách & Gộp Đơn hàng thông minh (`/orders/split-merge` — [`orders/split-merge/page.tsx`](frontend/src/app/orders/split-merge/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Chế độ Tách đơn (Split Order):**
  - Chọn 1 đơn hàng lớn (ví dụ đặt 50 tấn thép nhưng khách cần giao trước 20 tấn vào ngày mai, 30 tấn vào tuần sau).
  - Nhập số lượng tách cho Đợt 1 và Đợt 2 ➔ Bấm **`Xác nhận Tách Đơn`**.
  - **Kết quả:** Hệ thống sinh ra 2 mã đơn con (`SO-xxx-A` và `SO-xxx-B`) nối với đơn gốc, giúp Kho và Đội xe giao từng đợt độc lập.
- **Chế độ Gộp đơn (Merge Orders):**
  - Tích chọn từ 2 đơn hàng trở lên của cùng một khách hàng hoặc cùng tuyến đường giao ➔ Bấm **`Gộp thành Chuyến giao chung`**.
  - **Kết quả:** Đẩy dữ liệu sang `/trips/create` để tối ưu tải trọng xe.

---

### PHÂN HỆ 3: KHÁCH HÀNG (CRM), BÁO GIÁ CPQ, PORTAL & NHÀ CUNG CẤP (SRM)

#### 3.1. Hồ sơ Khách hàng B2B & Công nợ (`/crm/customers` — [`crm/customers/page.tsx`](frontend/src/app/crm/customers/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Bấm nút `+ Thêm Khách hàng B2B`:**
  - Mở cửa sổ nhập Tên doanh nghiệp, Mã số thuế, Người liên hệ, Nhóm bảng giá áp dụng và Hạn mức tín dụng tối đa (VNĐ).
  - Khi bấm **`Lưu Hồ Sơ`**, khách hàng mới được lưu vào hệ thống và xuất hiện ngay trong ô chọn Khách hàng tại màn hình Lên đơn (`/orders/create`) và Tạo Báo giá (`/crm/quotes/create`).

---

#### 3.2. Danh sách Báo giá (`/crm/quotes`) & Tạo Báo giá AI OCR (`/crm/quotes/create`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/crm/quotes/create`:**
  - Nhập thông tin khách hàng, tải yêu cầu báo giá của khách để AI bóc tách quy cách, hoặc thêm từng dòng sản phẩm để tính giá tự động.
  - Bấm **`In Báo Giá A4`** để xuất bản in PDF/A4 gửi khách hàng có đầy đủ bảng quy cách và điều khoản hiệu lực báo giá.
- **Tại `/crm/quotes`:**
  - Khi khách hàng đồng ý báo giá, bấm nút **`Chuyển thành Đơn hàng (Convert to SO)`** ➔ Hệ thống tự động chuyển toàn bộ mặt hàng và đơn giá từ Báo giá sang Đơn hàng chính thức tại `/orders`.

---

#### 3.3. Cổng Khách hàng (`/portal/customer`), Cổng Nhà cung cấp (`/portal/vendor`) & Đổi trả RMA (`/portal/rma`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/portal/customer`:**
  - Khách hàng nhập Mã đơn hàng hoặc xem danh sách đơn của mình để tự tra cứu tiến độ đơn hàng đang ở bước nào (Đang cắt tại xưởng hay Xe đã xuất bến), tải bản mềm chứng chỉ chất lượng CO/CQ và hóa đơn điện tử.
- **Tại `/portal/rma` (Quản lý Đổi trả & Bảo hành):**
  - Khi hàng giao bị cong vênh hoặc sai quy cách, nhập **Phiếu Yêu cầu Đổi trả (RMA)** gắn với Mã đơn hàng gốc, chọn lý do lỗi và tải ảnh hiện trường.
  - **Logic liên thông:** Khi bấm gửi RMA, dữ liệu tự động nối sang **Phòng QA/QC (`/quality/defects`)** để lập biên bản lỗi NCR và nối sang **Phòng Kế toán (`/finance`)** để cấn trừ công nợ cho khách.

---

#### 3.4. Danh mục Nhà cung cấp (`/srm/suppliers`) & Đấu thầu Báo giá e-RFQ (`/srm/rfq`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/srm/suppliers`:**
  - Quản lý điểm tín nhiệm (Scorecard) của từng Nhà cung cấp dựa trên 3 tiêu chí tự động: *Tỷ lệ giao đúng hạn*, *Tỷ lệ đạt chuẩn QC*, và *Độ cạnh tranh giá*.
- **Tại `/srm/rfq` (Đấu thầu e-RFQ):**
  - Khi kho thiếu nguyên vật liệu, chọn mặt hàng cần mua và gửi yêu cầu chào giá tới 3–5 nhà cung cấp cùng lúc.
  - Nhập hoặc nhận giá chào từ các nhà cung cấp ➔ Hệ thống tự động tô nổi **Nhà cung cấp có giá tốt nhất & thời gian giao nhanh nhất**.
  - Bấm **`Chọn Trúng Thầu & Tạo PO`** ➔ Tự động sinh Đơn đặt hàng mua (PO) tại `/procurement/orders`.

---

### PHÂN HỆ 4: SẢN XUẤT (MES), KỸ THUẬT CAD/BOM, CHẤT LƯỢNG (QC) & BẢO TRÌ (CMMS)

![Màn hình Điều hành Sản xuất MES & Lệnh Sản xuất MO](screenshots/guide_03_manufacturing_mes.png)

#### 4.1. Thư viện Bản vẽ CAD (`/drawings`), Upload Đa trang (`/drawings/upload`), Dual-Screen Review (`/drawings/[id]/review`) & Thay đổi Kỹ thuật ECR/ECO (`/drawings/engineering-change`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/drawings/upload`:**
  - Kéo thả file bản vẽ kỹ thuật (`.pdf`, `.dwg`, `.dxf`) nhiều trang vào vùng tải lên.
  - Hệ thống AI tự động tách từng trang bản vẽ, đọc khung tên (Title Block) và trích xuất danh mục chi tiết vật tư (BOM).
- **Tại `/drawings/[id]/review` (Màn hình Soát xét Kép Dual-Screen):**
  - **Bên trái:** Hiển thị bản vẽ kỹ thuật có công cụ phóng to/thu nhỏ, đo kích thước và ghim chú thích đỏ (Pin Annotation).
  - **Bên phải:** Hiển thị bảng Định mức nguyên vật liệu (BOM) được bóc tách từ bản vẽ đó.
  - Khi Kỹ sư trưởng bấm **`Phê duyệt Bản vẽ & Khóa BOM`**, định mức BOM này sẽ được chuyển thẳng sang `/planning` và `/manufacturing/orders` để tính lượng phôi cần xuất kho.
- **Tại `/drawings/engineering-change` (Quản lý Thay đổi Kỹ thuật ECR/ECO):**
  - Khi khách hàng yêu cầu sửa kích thước bản vẽ lúc đơn hàng đang chạy, tạo phiếu **ECR** ➔ Hệ thống tự động kiểm tra xem Lệnh sản xuất MO tại `/manufacturing` đã cắt phôi chưa để cảnh báo dừng máy kịp thời.

---

#### 4.2. Kế hoạch Sản xuất BOM (`/planning`), Tổng quan MES (`/manufacturing`), Lệnh Sản xuất MO (`/manufacturing/orders`), Lịch Gantt (`/manufacturing/dispatcher`), Quy trình Routing (`/manufacturing/routing`) & Tablet Xưởng (`/shopfloor/terminal`)

**Chuỗi Logic Liên thông Sản xuất (Nhập ở đâu ➔ Hiển thị ở đâu):**

- **Bước 1 — Tại `/planning` và `/manufacturing/orders` (Phát hành Lệnh sản xuất MO):**
  - **Nhập gì:** Bấm nút **`+ Tạo Lệnh Sản Xuất (MO)`**, chọn Đơn hàng gốc (SO), chọn Thành phẩm cần gia công, Số lượng kế hoạch, Phân xưởng thực hiện và Ngày hoàn thành.
  - **Logic xử lý (`POST /api/v1/manufacturing/orders`):** Hệ thống đối chiếu BOM với tồn kho nguyên liệu tại `/inventory`.
  - **Hiển thị gì:** Lệnh MO mới xuất hiện trong bảng danh sách với mã `MO-2026-xxx` và trạng thái `PLANNED` hoặc `IN_PROGRESS`.

- **Bước 2 — Tại `/manufacturing/dispatcher` (Lịch Điều độ Máy Gantt Chart):**
  - **Nhập gì:** Chọn Lệnh sản xuất MO và gán vào Máy gia công cụ thể (*Máy Cắt Laser Fiber #1*, *Máy Chấn CNC #2*, *Tổ Hàn Kết Cấu*).
  - **Hiển thị gì:** Thanh thời gian của lệnh MO hiển thị trực quan trên trục thời gian theo ca làm việc; nếu máy bị quá tải công suất (> 100%), thanh Gantt sẽ cảnh báo màu đỏ để điều độ viên chuyển sang máy dự phòng.

- **Bước 3 — Tại `/shopfloor/terminal` (Màn hình Cảm ứng Tablet cho Thợ Xưởng):**
  - **Nhập gì:** Công nhân đứng máy chọn Lệnh MO đang giao cho máy của mình, bấm nút **`Bắt Đầu Gia Công`**, nhập **Số lượng hoàn thành đạt chuẩn** và **Số lượng phế phẩm (Scrap)**, sau đó bấm **`Hoàn Tất Ca`**.
  - **Hiển thị gì:** Tiến độ `% Hoàn thành` của Lệnh MO tại `/manufacturing` và tiến độ đơn hàng tại `/orders` tự động tăng lên theo thời gian thực.

---

#### 4.3. Kiểm soát Chất lượng QA/QC (`/quality`), Chứng chỉ CO/CQ (`/quality/co-cq`), Lỗi NCR/CAPA (`/quality/defects`) & Biểu đồ Pareto 80/20 (`/quality/reports`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/quality` (Kiểm định IQC / PQC / OQC):**
  - Bấm **`+ Tạo Phiếu Kiểm Định QC`**, chọn Lô hàng hoặc Lệnh MO cần đo kiểm, nhập kết quả đo dung sai thực tế và chọn kết luận **`PASSED (Đạt)`** hoặc **`FAILED (Không đạt)`** (`POST /api/v1/quality/inspections`).
- **Nếu chọn `PASSED (Đạt)`:**
  - Lô hàng được mở khóa để nhập kho thành phẩm và tự động liên kết sang trang `/quality/co-cq` để cấp **Chứng chỉ Xuất xưởng (CQ)** kèm mã QR xác thực.
- **Nếu chọn `FAILED (Không đạt)`:**
  - Hệ thống chuyển thông tin lô lỗi sang trang `/quality/defects` để lập **Biên bản Không phù hợp (NCR)** và hành động khắc phục (**CAPA**), đồng thời cập nhật dữ liệu thống kê vào biểu đồ nguyên nhân lỗi **Pareto 80/20** tại `/quality/reports`.

---

#### 4.4. Bảo trì Máy móc & Đếm khuôn CMMS (`/maintenance` — [`maintenance/page.tsx`](frontend/src/app/maintenance/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- Theo dõi số giờ hoạt động và số lần dập khuôn của từng máy CNC.
- Khi bấm **`+ Lập Phiếu Bảo Trì Định Kỳ / Báo Hỏng`**, trạng thái máy chuyển sang `MAINTENANCE (Đang bảo trì)` và tự động khóa không cho phép gán lệnh sản xuất mới vào máy đó trên bảng Gantt (`/manufacturing/dispatcher`).

---

### PHÂN HỆ 5: KHO VẬN DUAL UOM (WMS), PDA QUÉT MÃ, ĐỘI XE (TMS) & MUA HÀNG (PROCUREMENT)

![Màn hình Quản lý Tồn kho Kép Dual UoM & Lô/Kệ](screenshots/guide_04_inventory_wms.png)

#### 5.1. Quản lý Tồn kho Kép Dual UoM (`/inventory` & `/inventory/stock`)

**Đặc trưng cốt lõi của SAGO WMS:**
- Mọi mặt hàng vật tư/thép/kính đều được quản lý song song **2 Đơn vị tính (Dual UoM)**:
  - **Đơn vị Vật lý (Primary UoM):** Tấm, Cây, Cuộn, Thanh (dùng để đếm khi xếp kệ và bốc xếp).
  - **Đơn vị Thương mại (Secondary UoM):** Kilogram - Kg hoặc Mét vuông - $m^2$ (dùng để tính tiền và cân tải trọng xe).

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/inventory/stock` ([`inventory/stock/page.tsx`](frontend/src/app/inventory/stock/page.tsx)):**
  - Lọc theo **Kho hàng (Kho A, Kho B, Bãi Thép)**, lọc theo **Khu vực kệ (Zone/Bin)** hoặc trạng thái tồn kho (*Sắp chạm ngưỡng ROP*, *Đang khóa chờ QC*).
  - Bấm nút **`+ Điều chỉnh Tồn kho / Gán Kệ`**: Nhập số lượng Cây/Tấm và số Kg thực tế ➔ Hệ thống tự động tính **Hệ số quy đổi thực tế (Kg/Tấm)** và cập nhật ngay vào bảng tồn kho trung tâm.

---

#### 5.2. Nhập kho GRN (`/inventory/inbound`), Xuất kho Pick-list (`/inventory/outbound`), Điều chuyển Kệ (`/inventory/transfers`), Kiểm kê (`/inventory/stocktaking`) & Phôi dư Off-cuts (`/inventory/off-cuts`)

**Chuỗi Logic Nhập – Xuất – Phôi dư:**

- **Khi Nhập kho tại `/inventory/inbound`:**
  - Chọn Đơn mua hàng (PO) hoặc Lệnh sản xuất (MO) vừa hoàn thành ➔ Nhập số lượng thực nhận và số cân thực tế tại trạm cân ➔ Bấm **`Xác nhận Nhập kho (GRN)`**.
  - **Hiển thị ở đâu:** Tồn kho tại `/inventory/stock` tăng lên; hệ thống sinh mã **Lô/Cuộn (Batch/Coil ID)** để truy xuất nguồn gốc.

- **Khi Xuất kho tại `/inventory/outbound`:**
  - Chọn Đơn bán hàng (SO) cần giao ➔ Hệ thống tự động đề xuất lô hàng xuất theo quy tắc **FIFO/FEFO** (Lô nào nhập trước xuất trước).
  - Bấm **`Xác nhận Soạn hàng (Pick-list)`** ➔ Trừ tồn kho khả dụng và đẩy danh sách kiện hàng sang bộ phận **Gom chuyến xe (`/trips/create`)**.

- **Khi Quản lý Phôi dư tại `/inventory/off-cuts`:**
  - Khi cắt 1 tấm thép 6m cho đơn hàng chỉ dùng hết 4.2m, phần phôi dư 1.8m được nhập vào `/inventory/off-cuts` kèm kích thước thực tế và dán nhãn QR riêng.
  - Khi có đơn hàng mới tại `/orders/create` có kích thước nhỏ hơn 1.8m, hệ thống sẽ ưu tiên gợi ý **Tận dụng Phôi dư Off-cut** trước khi cắt tấm nguyên mới, giúp tiết kiệm nguyên vật liệu.

---

#### 5.3. Sơ đồ Kệ 2D/3D Slotting (`/inventory/slotting`), Chi phí Lưu kho (`/inventory/costs`), Dự báo AI ROP (`/inventory/forecast-ai`) & Bộ 3 Màn hình PDA (`/pda/scan`, `/pda/inbound`, `/pda/pick`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/inventory/slotting`:**
  - Bấm vào từng ô kệ (Rack/Bin) trên sơ đồ 2D/3D để xem kệ đó đang chứa mã hàng nào, đã đầy bao nhiêu `%` tải trọng cho phép.
- **Tại `/inventory/forecast-ai`:**
  - Hệ thống AI phân tích tốc độ tiêu thụ 90 ngày qua để dự báo mặt hàng nào sắp đứt hàng trong 7 ngày tới.
  - Bấm nút **`Tạo Đề Xuất Mua Hàng (PR) Từ Dự Báo AI`** ➔ Đẩy thẳng danh sách vật tư cần bổ sung sang `/procurement/requests`.
- **Tại `/pda/scan`, `/pda/inbound`, `/pda/pick` (Giao diện Chuyên dụng cho Máy kiểm kho cầm tay PDA / Điện thoại):**
  - Thủ kho nhập hoặc quét mã Barcode/QR của Cuộn thép và mã QR của Ô kệ.
  - Nếu quét nhầm kệ hoặc nhầm lô hàng so với lệnh Pick-list, màn hình PDA sẽ báo đỏ và phát cảnh báo âm thanh để chống xuất nhầm hàng.

---

#### 5.4. Quản lý Đội xe (`/fleet/vehicles`), Tài xế (`/fleet/drivers`), Bảng giá cước (`/fleet/tariffs`), Lập chuyến (`/trips/create`), Điều phối Chuyến (`/trips`), Radar GPS (`/trips/map-tracking`), Chứng từ e-POD (`/trips/pod`) & Đối soát COD (`/trips/reconciliation`)

![Màn hình Điều phối Đội xe & Giao nhận TMS](screenshots/guide_05_trips_tms.png)

**Chuỗi Logic Giao nhận Vận tải (TMS):**

- **Bước 1 — Khai báo Đội xe & Cước phí (`/fleet/vehicles`, `/fleet/drivers`, `/fleet/tariffs`):**
  - Khai báo biển số xe, tải trọng tối đa (Kg), kích thước thùng xe (m), tài xế phụ trách và đơn giá cước theo Km/Khu vực.

- **Bước 2 — Gom đơn & Lập chuyến xe (`/trips/create`):**
  - **Nhập gì:** Tích chọn các đơn hàng đã soạn kho xong ở cột bên trái, chọn Xe tải và Tài xế ở cột bên phải.
  - **Logic kiểm tra tự động:** Hệ thống tự cộng tổng số Kg của các đơn được chọn và so sánh với **Tải trọng tối đa của xe**. Nếu vượt tải (ví dụ > 100% tải trọng đăng kiểm), hệ thống bật cảnh báo quá tải để điều chỉnh.
  - **Khi bấm `Phát Hành Chuyến Xe`:** Sinh mã chuyến `TRIP-2026-xxx` và hiển thị tại `/trips`.

- **Bước 3 — Giám sát Hành trình GPS (`/trips/map-tracking`):**
  - Chọn chuyến xe đang chạy để xem lộ trình di chuyển thực tế trên bản đồ, vận tốc hiện tại, các điểm dừng giao hàng và thời gian dự kiến đến nơi (ETA).

- **Bước 4 — Ký nhận Giao hàng Điện tử e-POD (`/trips/pod`) & Đối soát COD (`/trips/reconciliation`):**
  - Khi giao tới công trình, tài xế hoặc điều phối viên xác nhận số lượng thực giao, tải ảnh chụp biên bản giao nhận có chữ ký khách hàng và nhập số tiền thu hộ (COD) nếu có.
  - **Kết quả liên thông:** Đơn hàng tự động chuyển sang hoàn tất (`COMPLETED`), số tiền COD và chi phí cước xe được đẩy sang `/trips/reconciliation` và `/finance` để kế toán chốt sổ.

---

#### 5.5. Mua sắm Vật tư: Đề xuất Mua PR (`/procurement/requests`), Đơn mua PO (`/procurement/orders`), Hợp đồng Khung (`/procurement/contracts`) & Đối soát 3 Chiều OCR (`/procurement/ocr-matching`)

**Chuỗi Logic Mua hàng & Kiểm soát Hóa đơn Đầu vào:**
- **Tại `/procurement/requests` (Đề xuất mua hàng PR):**
  - Bấm **`+ Tạo Đề Xuất Mua (PR)`** (`POST /api/v1/procurement/requests`), nhập mặt hàng thiếu, số lượng cần mua và bộ phận yêu cầu.
- **Tại `/procurement/orders` (Đơn đặt hàng NCC - PO):**
  - Duyệt PR để chuyển thành **Đơn mua hàng PO** (`POST /api/v1/procurement/orders`) gửi cho Nhà cung cấp.
- **Tại `/procurement/ocr-matching` (Đối soát 3 Chiều Tự động — 3-Way Matching):**
  - Hệ thống tự động đặt 3 chứng từ lên bàn cân so sánh:
    1. **Đơn đặt hàng (PO)** — Số lượng & Đơn giá đã thỏa thuận.
    2. **Phiếu nhập kho thực tế (GRN từ `/inventory/inbound`)** — Số lượng cân thực tế tại kho.
    3. **Hóa đơn GTGT của Nhà cung cấp (Invoice OCR)** — Số tiền nhà cung cấp đòi thanh toán.
  - **Hiển thị gì:** Nếu cả 3 khớp nhau (sai số trong ngưỡng cho phép), hệ thống bật nhãn xanh **`KHỚP 3 CHIỀU — CHO PHÉP THANH TOÁN`** và đẩy lệnh chi sang `/finance`. Nếu lệch giá hoặc lệch số cân, hệ thống tô đỏ dòng lệch và khóa thanh toán.

---

### PHÂN HỆ 6: TÀI CHÍNH KẾ TOÁN, TÀI TRỢ CHUỖI CUNG ỨNG (SCF), BÁO CÁO BI & KIỂM TOÁN XANH ESG

![Màn hình Quản lý Thu - Chi, Công nợ & Đối soát Tài chính](screenshots/guide_06_finance_scf.png)

#### 6.1. Quản lý Thu - Chi & Công nợ (`/finance` — [`finance/page.tsx`](frontend/src/app/finance/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Bấm nút `+ Lập Phiếu Thu / Phiếu Chi`:**
  - Chọn loại giao dịch (Thu tiền hàng từ Khách B2B hoặc Chi trả tiền mua vật tư cho Nhà cung cấp), nhập số tiền và chọn Mã đơn hàng / Hóa đơn đối ứng.
  - **Kết quả liên thông:** Ngay khi lưu phiếu thu, **Dư nợ hiện tại** của khách hàng đó tại `/crm/customers` và `/orders/create` được trừ đi tương ứng, giúp giải phóng hạn mức tín dụng để khách đặt đơn mới.

---

#### 6.2. Tài chính Chuỗi cung ứng SCF (`/finance/scf` — [`finance/scf/page.tsx`](frontend/src/app/finance/scf/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- Chọn các hóa đơn phải thu B2B đã được khách hàng nghiệm thu hoặc các khoản phải trả nhà cung cấp để đề nghị Ngân hàng liên kết giải ngân tài trợ vốn lưu động sớm (Factoring / Reverse Factoring).
- Hệ thống tự tính lãi suất chiết khấu theo số ngày ứng trước và hiển thị số tiền thực nhận.

---

#### 6.3. Báo cáo BI Tổng hợp (`/reports`), KPI Logistics (`/reports/logistics`), Doanh thu & Margin (`/reports/operations`) & Kiểm toán Phát thải Carbon ESG (`/analytics/esg`)

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- **Tại `/reports` & `/reports/operations`:**
  - Phân tích cơ cấu doanh thu, giá vốn, chi phí vận hành và lợi nhuận ròng theo từng ngành hàng (Thép, Kính, Gỗ, VLXD) và theo từng nhân viên kinh doanh.
- **Tại `/reports/logistics`:**
  - Theo dõi tỷ lệ giao hàng đúng hạn và đủ số lượng (**OTIF**), chi phí vận chuyển trên mỗi Kg hàng hóa, và hiệu suất khai thác từng đầu xe.
- **Tại `/analytics/esg`:**
  - Hệ thống tự động quy đổi lượng điện tiêu thụ tại nhà máy (`/manufacturing`) và lượng dầu Diesel tiêu thụ của đội xe (`/trips`) ra lượng phát thải khí nhà kính ($\text{tCO}_2\text{e}$ Scope 1, Scope 2, Scope 3) để xuất báo cáo tiêu chuẩn Xanh ESG phục vụ các đơn hàng xuất khẩu.

---

### PHÂN HỆ 7: QUẢN TRỊ HỆ THỐNG & TRUNG TÂM 12 MODULE CÁ NHÂN HÓA (v2.2)

![Trung tâm Cấu hình & 12 Module Cá nhân hóa Doanh nghiệp](screenshots/guide_07_settings_hub.png)

#### 7.1. Hub Cài đặt 12 Module (`/settings` — [`settings/page.tsx`](frontend/src/app/settings/page.tsx))

**Nhập / Bấm ở đâu ➔ Hiển thị cái gì:**
- Tại khu vực **Trình kích hoạt Gói Ngành nghề 1-Click (Industry Preset)** ở cuối trang:
  - Bấm chọn 1 trong 4 gói ngành (*Thép & Kim loại*, *Kính & Nhôm*, *Gỗ & Nội thất*, *VLXD Tổng hợp*).
  - Hệ thống tự động nạp bộ thông số chuẩn của ngành đó cho toàn bộ các module CPQ, Công thức và Quy tắc phân bổ kho.

---

#### 7.2. Chi tiết Các Màn hình Cấu hình Chuyên sâu (`/settings/*`)

- **Quản lý Nhân sự & Phân quyền RBAC (`/settings/users`):**
  - Thêm mới tài khoản nhân viên, gán Phòng ban và gán Vai trò (*ADMIN, SALES, KẾ TOÁN, KỸ THUẬT, THỦ KHO, ĐIỀU VẬN, QC, GIÁM ĐỐC*).
  - Bật/tắt quyền Xem, Thêm, Sửa, Phê duyệt cho từng phân hệ trên ma trận phân quyền.

- **Master SKU & Quy đổi Dual UoM (`/settings/items`):**
  - Khai báo Mã vật tư (SKU), Tên hàng, Đơn vị chính (Tấm/Cây), Đơn vị phụ (Kg), Tỷ trọng chuẩn và Định mức tồn kho tối thiểu (ROP).
  - Bấm **`Lưu Vật Tư`** ➔ Cập nhật tức thì vào danh mục hàng hóa toàn hệ thống.

- **Mẫu Bảng tính CPQ 4 Ngành (`/settings/cpq-templates`):**
  - Cấu hình ẩn/hiện các cột kích thước, thêm cột tùy biến cho bảng báo giá và bảng lên đơn hàng.

- **Động cơ Công thức AST & Sandbox Kiểm thử (`/settings/formula-engine`):**
  - Viết công thức tính khối lượng, diện tích, hao hụt cắt phôi và nhập số liệu giả lập vào khu vực **Sandbox** để kiểm tra kết quả tính toán ngay trên màn hình trước khi áp dụng chính thức.

- **Chính sách Giá, Trần Margin & Bậc thang (`/settings/pricing-policies`):**
  - Thiết lập mức giá bán theo từng nhóm khách hàng (Đại lý Cấp 1, Nhà thầu VIP, Khách lẻ) và thiết lập ngưỡng `% Margin tối thiểu` (nếu thấp hơn ngưỡng này, đơn hàng tại `/orders/create` sẽ tự động bị chặn để chờ Giám đốc duyệt).

- **Quy tắc Tự động Phân bổ Kho & Xe (`/settings/allocation-rules`):**
  - Thiết lập quy tắc ưu tiên: Ví dụ đơn giao tại Bình Dương/Đồng Nai thì tự động phân bổ xuất từ **Kho VSIP Bình Dương**; đơn có chiều dài thanh > 6m thì tự động gán nhóm **Xe Cẩu Thùng Dài**.

- **Mẫu in Chứng từ PDF & Trường Động JSONB (`/settings/custom-fields`):**
  - Thêm các trường thông tin đặc thù vào Đơn hàng/Khách hàng mà không cần sửa cấu trúc cơ sở dữ liệu; tùy chỉnh tiêu đề, logo và chân chữ ký cho mẫu in A4.

- **Tích hợp 3PL, Sàn TMĐT & Hóa đơn điện tử (`/settings/integrations`):**
  - Cấu hình Webhook và API Key kết nối với hệ thống Hóa đơn điện tử (Viettel S-Invoice, MISA MeInvoice), đối tác vận chuyển 3PL và thiết bị cân điện tử tại kho.

- **Nhật ký Kiểm toán Bất biến (`/settings/audit-logs`):**
  - Ghi vết 100% thao tác nhạy cảm trong hệ thống (Ai đã sửa giá đơn hàng, Ai đã duyệt vượt hạn mức công nợ, Ai đã điều chỉnh tồn kho, vào lúc mấy giờ, địa chỉ IP nào, giá trị cũ và giá trị mới là gì).

- **Hồ sơ Cá nhân, Chữ ký số & Ủy quyền Phê duyệt (`/profile`):**
  - Quản lý thông tin tài khoản đang đăng nhập, đăng ký mẫu chữ ký số điện tử để ký duyệt PO/Báo giá/Lệnh xuất kho, và bật **Chế độ Ủy quyền (Delegation)** cho cấp phó duyệt thay trong thời gian đi công tác.

---

## PHẦN III. TÀI KHOẢN ĐĂNG NHẬP & PHÍM TẮT NHANH

### 1. Phím tắt & Tiện ích Giao diện Toàn cục
- **Thu gọn / Mở rộng Thanh Menu Trái (Sidebar):** Nhấn tổ hợp phím `Ctrl + B` (hoặc `Cmd + B` trên Mac), hoặc bấm biểu tượng đóng/mở ở góc trên bên trái Header.
- **Tìm kiếm Nhanh Đơn hàng / Khách hàng:** Bấm biểu tượng Kính lúp trên thanh Header tầng 1, nhập mã đơn rồi nhấn `Enter`.
- **Trợ lý AI Toàn cục (Floating AI Widget):** Bấm nút tròn AI ở góc dưới bên phải màn hình ở bất kỳ trang nào để hỏi đáp nhanh số liệu vận hành.
- **Xuất Excel (`.csv`) & In Chứng từ Khổ A4:** Có mặt ở thanh công cụ phía trên của tất cả các màn hình danh sách và báo cáo.

### 2. Thông tin Đăng nhập Mặc định (`/auth/login`)
- **Email Quản trị viên:** `admin@sago.vn`
- **Mật khẩu:** `Admin@123` (hoặc sử dụng nút **Đăng nhập nhanh Demo** trên màn hình đăng nhập).

