# Bộ Slide Hướng Dẫn Sử Dụng & Luồng Ràng Buộc Hệ Thống SAGO ERP (Cobalt 5.0)

> [!IMPORTANT]
> **Tài liệu Trình chiếu & Đào tạo Vận hành Toàn diện (`12 Slides`)**
> Bộ slide này bao gồm:
> 1. **Sơ đồ Tổng thể Luồng Truyền Dữ Liệu Liên Trang** (*Trang nào truyền sang trang nào*).
> 2. **Ma trận Ràng buộc Nghiệp vụ Cốt lõi** (*Cái gì ràng buộc với cái gì: Hạn mức tín dụng, Tồn kho kép Dual-UoM, Định mức BOM, Máy CNC, Tải trọng xe, Đối soát 3 chiều*).
> 3. **Carousel 10 Slide Hướng dẫn Từng Phân hệ** kèm **Hình ảnh Demo thực tế** giao diện `COBALT 5.0`.

---

## PHẦN 1: SƠ ĐỒ TỔNG THỂ — TRANG NÀO TRUYỀN DỮ LIỆU TỚI TRANG NÀO?

```mermaid
flowchart TD
    subgraph CFG["⚙️ TẦNG CẤU HÌNH NỀN TẢNG (/settings/*)"]
        S1["Danh mục Vật tư & Tỷ trọng (/settings/items)"]
        S2["Bảng giá & Công thức CPQ (/settings/cpq-templates)"]
        S3["Quy tắc Phê duyệt & Hạn mức (/settings/approval-rules)"]
        S4["Danh mục Kho/Kệ & Đội xe (/settings/warehouses & /fleet)"]
    end

    subgraph CRM_OMS["💼 TẦNG KINH DOANH & ĐƠN HÀNG (/crm/* & /orders/*)"]
        P1["1. Hồ sơ Khách hàng B2B (/crm/customers)<br/>Quản lý MST, Cấp đại lý, Hạn mức Công nợ"]
        P2["2. Báo giá Kỹ thuật CPQ (/crm/quotes)<br/>Bóc tách bản vẽ CAD/AI → Tính giá thành"]
        P3["3. Quản lý Đơn hàng OMS (/orders & /orders/create)<br/>12 Trạng thái Enum • Tách/Gộp đơn • Khóa Hạn mức"]
    end

    subgraph MES_WMS["🏭 TẦNG SẢN XUẤT & KHO VẬN (/production/* & /inventory/*)"]
        P4["4. Kho Vận Kép Dual-UoM (/inventory)<br/>Kiểm tra Tồn khả dụng (Tấm/Cây ↔ Kg/Tấn)<br/>Giữ chỗ vật tư (Allocated) hoặc Tạo PR Mua hàng"]
        P5["5. Điều hành Sản xuất MES (/production)<br/>Lệnh SX (MO) → Gán máy CNC → Báo cáo Phế liệu & QC"]
    end

    subgraph TMS_FIN["🚚 TẦNG GIAO NHẬN & TÀI CHÍNH (/trips/* & /finance/*)"]
        P6["6. Điều phối Đội xe TMS (/trips)<br/>Ghép đơn theo Tuyến & Tải trọng → Ký nhận ePOD"]
        P7["7. Tài chính & Đối soát 3 Chiều (/finance)<br/>Khớp PO - Phiếu Xuất Kho - ePOD → Giải phóng Hạn mức"]
    end

    subgraph CENTER["🌐 TẦNG ĐIỀU HÀNH TRUNG TÂM (/ & /dashboard)"]
        P0A["Bản đồ Nhà máy 3D (/)<br/>Nhận sự kiện Real-time 5s → Cộng +1 thông báo trên 9 Phòng ban"]
        P0B["Control Tower 360° (/dashboard)<br/>Tổng hợp OEE, OTIF, SLA, Radar Vệ tinh GPS & Cảnh báo AI"]
    end

    S1 -->|"Truyền hệ số quy đổi Kg/Tấm & ROP"| P2 & P4
    S2 -->|"Truyền đơn giá gia công & biên lợi nhuận"| P2
    S3 -->|"Truyền ngưỡng chặn công nợ & SLA"| P3 & P7
    S4 -->|"Truyền sức chứa kệ & tải trọng xe"| P4 & P6

    P1 -->|"Ràng buộc: Hạn mức khả dụng & Cấp giá"| P2 & P3
    P2 -->|"Nút 'Chuyển thành Đơn hàng' (Truyền BOM & Giá)"| P3
    P3 -->|"Kiểm tra & Tạm giữ Tồn kho (Reserve Stock)"| P4
    P4 -->|"Đủ phôi thép → Phát hành Lệnh Sản xuất (MO)"| P5
    P5 -->|"Hoàn tất QC → Nhập kho Thành phẩm & Tạo yêu cầu Giao"| P4 & P6
    P6 -->|"Tài xế ký ePOD → Kích hoạt Đối soát Công nợ"| P7
    P7 -->|"Thu tiền xong → Hoàn trả Hạn mức Tín dụng"| P1

    P2 & P3 & P4 & P5 & P6 & P7 -.->|"Broadcast sự kiện (deptActivityBus)"| P0A & P0B
```

---

## PHẦN 2: BỘ SLIDE TRÌNH CHIẾU CHI TIẾT TỪNG TRANG (CAROUSEL 10 SLIDES)

````carousel
### SLIDE 1: TRUNG TÂM ĐIỀU HÀNH — BẢN ĐỒ NHÀ MÁY 3D (`/`)
![Bản đồ Điều hành Nhà máy 3D](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_01_3d_campus.png)

#### 1. Cách sử dụng trang ([`page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/page.tsx) & [`SagoCampus3DScene.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/components/SagoCampus3DScene.tsx))
- **Quan sát & Tương tác 3D**: Kéo chuột trên nền bản đồ để di chuyển góc nhìn; dùng cụm nút **`+` / `-` / `Mặc định`** ở góc dưới bên trái để thu phóng hoặc khôi phục vị trí chuẩn.
- **Kéo-Thả đổi vị trí Phòng ban**: Nhấn giữ vào bất kỳ phòng ban nào và **kéo thả sang ô của phòng ban khác** để đổi chỗ — phòng ban chuyển đến ô nào sẽ **tự động nhận đúng kích thước phối cảnh của ô đó**.
- **Xem chi tiết & Thông báo `5s → +1`**: Khi có sự kiện mới, thẻ thông báo nổi lên 5 giây trên nóc phòng ban rồi thu gọn thành huy hiệu **`+1`, `+2`**. Bấm vào phòng ban để mở ngăn kéo chi tiết KPI bên phải và xóa số thông báo chưa đọc.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Nhận dữ liệu từ**: Tất cả các trang (`/orders`, `/production`, `/inventory`, `/trips`, `/finance`) qua kênh sự kiện [`deptActivityBus.ts`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/lib/deptActivityBus.ts).
- **Truyền dữ liệu tới**:
  - Nút **`+ Đơn hàng mới`** → Mở [`/orders/create`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/create/page.tsx).
  - Nút **`GIS`** → Chuyển sang [`/dashboard`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/dashboard/page.tsx) (Control Tower 360°).
  - Đồng bộ danh sách phòng ban và vị trí qua `localStorage` (`sago_enabled_dept_codes`) với trang [`/departments`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/departments/page.tsx).
<!-- slide -->
### SLIDE 2: EXECUTIVE CONTROL TOWER 360° & RADAR VỆ TINH (`/dashboard`)
![Control Tower 360 & Radar Vệ tinh](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_02_control_tower.png)

#### 1. Cách sử dụng trang ([`dashboard/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/dashboard/page.tsx) & [`SatelliteFleetRadarMap.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/components/map/SatelliteFleetRadarMap.tsx))
- **Thanh lọc thời gian & Nhà máy (Góc trên phải)**: Chọn nhanh **`Hôm nay` / `7 ngày` / `Tháng 10`**, lọc theo nhà máy (*VSIP 1, Sóng Thần 2, Mỹ Phước 3*) hoặc bấm **`Xuất PDF/CSV`**.
- **Dải 5 Thẻ KPI Siêu gọn**: Theo dõi tức thời *Đơn hàng OMS, Nguy cơ trễ SLA, Hiệu suất máy OEE, Giao đúng hạn OTD, Tồn kho chạm ngưỡng ROP*.
- **Bản đồ Vệ tinh Đội xe GPS**:
  - Bấm chọn các viên thuốc biển số xe (`51C-889.12`, `51C-982.15`...) ở thanh **`KHÓA MỤC TIÊU NHANH`** để khóa camera vào xe đó.
  - Chuyển chế độ nền **`Vệ tinh` / `Giao thông` / `Đêm`** hoặc bấm **`Mở rộng Bản đồ 100%`** để giám sát toàn màn hình.
- **Cột Cảnh báo AI (Bên phải)**: Bấm **`⚡ Điều phối AI`** trên từng cảnh báo để mở ngay phương án xử lý tự động.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Nhận dữ liệu từ**:
  - Trạng thái đơn hàng & SLA từ [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx).
  - Tọa độ GPS, vận tốc và cảnh báo kẹt phà từ [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx).
  - Sự cố dừng máy CNC (Andon) từ [`/production`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx) và cảnh báo thiếu phôi thép từ [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx).
<!-- slide -->
### SLIDE 3: HỒ SƠ KHÁCH HÀNG B2B & BÁO GIÁ KỸ THUẬT CPQ (`/crm/quotes`)
![Báo giá Kỹ thuật CPQ](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_03_crm_quotes.png)

#### 1. Cách sử dụng trang ([`crm/quotes/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/quotes/page.tsx) & [`crm/customers/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/customers/page.tsx))
- **Bước 1 — Chọn Khách hàng B2B**: Chọn tổng thầu/đối tác từ danh mục [`/crm/customers`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/customers/page.tsx) (hệ thống tự động áp dụng cấp giá Đại lý Cấp 1 / VIP và kiểm tra công nợ hiện tại).
- **Bước 2 — Cấu hình Thông số Gia công (CPQ)**: Nhập mác thép (`SS400`, `Q345B`, `Inox 304`), độ dày (`mm`), chiều dài/rộng, số lượng tấm và chọn công đoạn gia công (*Cắt Laser CNC, Chấn định hình, Sơn tĩnh điện*).
- **Bước 3 — Kiểm tra Biên lợi nhuận & Phê duyệt**: Hệ thống tự tính khối lượng riêng (`Kg`), chi phí phôi + giờ máy + hao hụt phế liệu. Nếu chiết khấu vượt ngưỡng cho phép, hệ thống yêu cầu Giám đốc phê duyệt.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Ràng buộc với Cấu hình**: Lấy đơn giá phôi từ [`/settings/items`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/items/page.tsx), công thức tính giờ máy từ [`/settings/cpq-templates`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/cpq-templates/page.tsx) và ngưỡng chiết khấu từ [`/settings/approval-rules`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/approval-rules/page.tsx).
- **Truyền sang trang Đơn hàng**: Khi báo giá ở trạng thái **`ĐÃ DUYỆT (APPROVED)`**, bấm chuyển đổi sẽ truyền toàn bộ danh mục vật tư (BOM) và đơn giá chốt sang [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx).
<!-- slide -->
### SLIDE 4: QUẢN LÝ ĐƠN HÀNG OMS & BÓC TÁCH AI PO (`/orders`)
![Quản lý Đơn hàng OMS](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_04_orders_oms.png)

#### 1. Cách sử dụng trang ([`orders/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx) & [`orders/create/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/create/page.tsx))
- **Thanh công cụ 1 dòng gọn gàng**: Tìm nhanh theo mã `#SO-...`, lọc theo **12 Trạng thái Enum chuẩn**, Kênh bán, Tình trạng kho, hoặc bấm **`Xuất Excel`**, **`Tách / Gộp đơn`**, **`+ Tạo đơn hàng mới`**.
- **Tạo đơn bằng AI OCR (`/orders/create`)**: Tải file PDF/Ảnh PO hoặc bản vẽ kỹ thuật lên → AI tự động bóc tách bảng quy cách hàng hóa, kiểm tra tồn kho khả dụng (`Available-to-Promise`) và cảnh báo ngay nếu thiếu vật tư.
- **Tách / Gộp đơn linh hoạt**: Cho phép tách 1 đơn hàng lớn thành nhiều đợt giao (Partial Delivery) theo tiến độ công trường.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Ràng buộc Tín dụng (Credit Gate)**: Nếu `Tổng công nợ hiện tại + Giá trị đơn mới > Hạn mức tín dụng` của khách hàng tại [`/crm/customers`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/customers/page.tsx), đơn hàng tự động chuyển sang khóa chờ Ban Giám đốc/Kế toán duyệt mở khóa.
- **Ràng buộc Tồn kho & Sản xuất**:
  - Khi xác nhận đơn (`CONFIRMED`), hệ thống gửi lệnh **Tạm giữ tồn kho (`Allocated`)** sang [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx).
  - Với các mặt hàng cần gia công cắt/chấn, đơn hàng sinh ra **Lệnh Sản xuất (`MO-...`)** truyền thẳng sang [`/production`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx).
<!-- slide -->
### SLIDE 5: ĐIỀU HÀNH SẢN XUẤT MES & MÁY CNC (`/production`)
![Điều hành Sản xuất MES](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_05_production_mes.png)

#### 1. Cách sử dụng trang ([`production/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx) & [`production/workboard/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/workboard/page.tsx))
- **Quản lý Lệnh Sản xuất (`MO - Manufacturing Order`)**: Xem danh sách lệnh SX phát sinh từ đơn hàng `#SO`, tiến độ hoàn thành (`%`), hạn chót SLA và xưởng phụ trách.
- **Điều độ Máy CNC & Tổ đội**: Gán lệnh MO vào từng máy (*Laser Fiber 12kW, Máy chấn Amada, Dây chuyền Sơn tĩnh điện*). Nếu máy gặp sự cố, công nhân bấm nút **Andon** trên [`/production/workboard`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/workboard/page.tsx) để báo đỏ toàn hệ thống.
- **Ghi nhận Phế liệu & Kiểm định QC**: Nhập sản lượng đạt (`OK`), phế liệu (`Scrap Kg`) và biên bản lỗi `NCR` nếu cần gia công lại.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Ràng buộc Vật tư đầu vào**: Chỉ các lệnh `MO` đã được Kho [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx) xuất phôi thép (`Issued to Production`) mới được phép bấm **`Bắt đầu Gia công`**.
- **Truyền dữ liệu đầu ra**:
  - Khi `MO` hoàn tất kiểm định QC (`QC_PASSED`), hệ thống tự động:
    1. Cộng tồn kho **Thành phẩm** và cộng kho **Phế liệu thu hồi** tại [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx).
    2. Cập nhật trạng thái đơn hàng tại [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx) sang **`READY_TO_SHIP (Sẵn sàng giao)`**.
    3. Đẩy yêu cầu xếp chuyến sang [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx).
<!-- slide -->
### SLIDE 6: KHO VẬN WMS — QUẢN LÝ TỒN KHO KÉP DUAL-UOM (`/inventory`)
![Kho Vận WMS Dual-UoM](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_06_inventory_wms.png)

#### 1. Cách sử dụng trang ([`inventory/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx))
- **Thanh lọc 1 dòng**: Tìm kiếm theo mã SKU, lọc theo Kho (*Kho VSIP, Kho Sóng Thần*), Nhóm vật tư hoặc Tình trạng chạm ngưỡng an toàn (`ROP`).
- **Theo dõi Tồn kho Kép (`Dual-UoM`)**: Mọi mã thép đều hiển thị song song **Đơn vị Vật lý (`Tấm / Cây / Cuộn`)** và **Đơn vị Khối lượng thực cân (`Kg / Tấn`)**, kèm dung sai cân điện tử (`±0.3%`).
- **Truy xuất Lô/Cuộn (`Batch/Heat No.`) & Vị trí Kệ (`Bin Location`)**: Kiểm tra chính xác cuộn thép đang nằm ở dãy kệ nào (`Kệ A1-04`, `Bãi C2`) và tạo phiếu Nhập/Xuất/Chuyển kho.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Công thức Ràng buộc Tồn kho Khả dụng**:
  $$\text{Tồn Khả Dụng (Available)} = \text{Tồn Thực Tế (On-Hand)} - \text{Đang Giữ Chỗ Cho Đơn Hàng (Allocated)}$$
- **Ràng buộc Cảnh báo Mua hàng (`ROP Gate`)**: Khi `Tồn Khả Dụng <= Ngưỡng Tồn tối thiểu (ROP)` (cấu hình tại [`/settings/items`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/items/page.tsx)), hệ thống tự động phát cảnh báo đỏ lên [`/dashboard`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/dashboard/page.tsx) và thông báo cho Phòng Mua hàng trên Bản đồ 3D [`/`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/page.tsx).
<!-- slide -->
### SLIDE 7: ĐIỀU PHỐI ĐỘI XE GIAO NHẬN TMS & EPOD (`/trips`)
![Điều phối Đội xe TMS](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_07_trips_tms.png)

#### 1. Cách sử dụng trang ([`trips/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx) & [`trips/map-tracking/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/map-tracking/page.tsx))
- **Lập Chuyến & Ghép Đơn (`Consolidation`)**: Chọn các đơn hàng có trạng thái `READY_TO_SHIP` cùng tuyến đường (*KCN Mỹ Phước 3, KCN Amata, KCN Nhơn Trạch*) để ghép vào 1 xe tải/đầu kéo.
- **Giám sát Hành trình & Cảnh báo Trễ SLA**: Bấm sang [`/trips/map-tracking`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/map-tracking/page.tsx) để xem vị trí GPS thời gian thực, vận tốc và dự kiến giờ đến (`ETA`).
- **Xác nhận Giao hàng Điện tử (`ePOD`)**: Khi xe tới công trường, tài xế chụp ảnh biên bản cân hàng + chữ ký điện tử của chỉ huy trưởng công trường.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Ràng buộc Tải trọng & Khổ xe (`Payload Constraint`)**:
  $$\sum \text{Trọng lượng thực xuất các đơn ghép (Tấn)} \le \text{Tải trọng cho phép của xe (Tấn)}$$
  Nếu vượt tải trọng cấu hình tại [`/settings/fleet`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/fleet/page.tsx), hệ thống chặn xuất bến hoặc yêu cầu tách chuyến.
- **Truyền sang Tài chính**: Ngay khi chuyến xe cập nhật trạng thái **`DELIVERED (Đã ký ePOD)`**, dữ liệu sản lượng thực giao và phí vận chuyển được đẩy tự động sang [`/finance`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/finance/page.tsx).
<!-- slide -->
### SLIDE 8: TÀI CHÍNH KẾ TOÁN & ĐỐI SOÁT 3 CHIỀU (`/finance`)
![Tài chính & Đối soát 3 Chiều](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_08_finance_scf.png)

#### 1. Cách sử dụng trang ([`finance/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/finance/page.tsx) & [`finance/reconciliation/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/finance/reconciliation/page.tsx))
- **Quản lý Thu - Chi & Tuổi nợ (`Aging AR/AP`)**: Theo dõi dòng tiền thực thu, công nợ phải thu khách hàng B2B theo các mốc *Trong hạn, Quá hạn 1–30 ngày, Quá hạn > 30 ngày*.
- **Đối soát Tự động 3 Chiều (`/finance/reconciliation`)**: Hệ thống tự động so khớp 3 chứng từ:
  1. **Đơn đặt hàng (`SO/PO`)** từ [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx)
  2. **Phiếu xuất kho thực cân (`Goods Issue`)** từ [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx)
  3. **Biên bản giao hàng (`ePOD`)** từ [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx)
- **Phát hành Hóa đơn & Gạch nợ**: Tạo phiếu thu/chi và xuất bảng kê đối soát công nợ cuối tháng.

#### 2. Luồng truyền dữ liệu & Ràng buộc
- **Ràng buộc Dung sai Khối lượng**: Nếu chênh lệch giữa khối lượng đặt (`PO`) và khối lượng cân thực tế khi giao (`ePOD`) nằm trong ngưỡng cấu hình (`±0.5%`), hệ thống tự động tính tiền theo **khối lượng thực giao** và duyệt xuất hóa đơn VAT.
- **Vòng lặp Khép kín Công nợ**: Khi Kế toán bấm **`Xác nhận Thu tiền`**, hạn mức tín dụng của khách hàng tại [`/crm/customers`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/customers/page.tsx) được hoàn trả ngay lập tức để khách đặt đơn mới.
<!-- slide -->
### SLIDE 9: TRUNG TÂM CẤU HÌNH 12 MODULE QUẢN TRỊ (`/settings`)
![Trung tâm Cấu hình 12 Module](/C:/Users/Admin/.gemini/antigravity/brain/a5292f57-1752-45fa-ad00-93506b59ca8c/slide_09_settings_hub.png)

#### 1. Cách sử dụng trang ([`settings/page.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/page.tsx))
- **12 Module Cá nhân hóa Doanh nghiệp**:
  1. **Thông tin Doanh nghiệp & Chi nhánh** ([`/settings/company`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/company/page.tsx))
  2. **Người dùng & Phân quyền RBAC** ([`/settings/users`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/users/page.tsx), [`/settings/roles`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/roles/page.tsx))
  3. **Danh mục Vật tư & Quy đổi Dual-UoM** ([`/settings/items`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/items/page.tsx))
  4. **Công thức Báo giá CPQ** ([`/settings/cpq-templates`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/cpq-templates/page.tsx))
  5. **Luồng Đơn hàng & SLA** ([`/settings/workflows`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/workflows/page.tsx))
  6. **Sơ đồ Kho & Vị trí Kệ** ([`/settings/warehouses`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/warehouses/page.tsx))
  7. **Đội xe & Định mức Nhiên liệu** ([`/settings/fleet`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/fleet/page.tsx))
  8. **Quy tắc Phê duyệt & Hạn mức Tín dụng** ([`/settings/approval-rules`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/approval-rules/page.tsx))
  9. **Mẫu In ấn & Biểu mẫu** ([`/settings/print-templates`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/print-templates/page.tsx))
  10. **Cấu hình AI Copilot & Thông báo** ([`/settings/notifications`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/notifications/page.tsx))
  11. **Tích hợp API / Hóa đơn điện tử / Cầu cân** ([`/settings/integrations`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/integrations/page.tsx))
  12. **Nhật ký Bảo mật Audit Logs** ([`/settings/audit-logs`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/audit-logs/page.tsx))

#### 2. Ràng buộc Hệ thống
- Mọi thay đổi về giá, hạn mức tín dụng, phê duyệt vượt trần hoặc sửa tồn kho đều tự động ghi vết bất biến (`Immutable Log`: Ai sửa, IP nào, Giá trị cũ → Giá trị mới) vào [`/settings/audit-logs`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/audit-logs/page.tsx).
````

---

## PHẦN 3: BẢNG TỔNG HỢP RÀNG BUỘC NGHIỆP VỤ & LUỒNG TRUYỀN DỮ LIỆU

| STT | Ràng buộc Nghiệp vụ (Cái gì ràng buộc cái gì?) | Trang Nguồn (Khởi tạo / Cấu hình) | Trang Đích (Bị kiểm soát / Nhận dữ liệu) | Cơ chế Kiểm soát Tự động trong Hệ thống |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Ràng buộc Hạn mức Tín dụng & Công nợ quá hạn** | [`/crm/customers`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/customers/page.tsx) & [`/settings/approval-rules`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/approval-rules/page.tsx) | [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx) & [`/orders/create`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/create/page.tsx) | Chặn tự động phát hành lệnh SX nếu `Dư nợ hiện tại + Đơn mới > Hạn mức tín dụng` hoặc khách có hóa đơn quá hạn `> 30 ngày`, đẩy yêu cầu trình ký Giám đốc. |
| **2** | **Ràng buộc Biên lợi nhuận & Đơn giá CPQ** | [`/settings/cpq-templates`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/cpq-templates/page.tsx) & [`/settings/items`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/items/page.tsx) | [`/crm/quotes`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/crm/quotes/page.tsx) | Tự động tính `Giá vốn = Phôi thép + Giờ máy CNC + Hao hụt`. Nếu Sales nhập chiết khấu làm biên lợi nhuận thấp hơn ngưỡng sàn, báo giá bị khóa chờ phê duyệt. |
| **3** | **Ràng buộc Tồn kho Kép (`Dual-UoM`: Tấm/Cây ↔ Kg/Tấn)** | [`/settings/items`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/items/page.tsx) | [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx), [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx), [`/production`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx) | Mọi giao dịch nhập/xuất kho phải ghi nhận đồng thời số lượng vật lý (`Tấm/Cây`) và khối lượng cân thực tế (`Kg`). Cảnh báo nếu lệch tỷ trọng chuẩn quá `±0.5%`. |
| **4** | **Ràng buộc Giữ chỗ Vật tư (`ATP / Stock Reservation`)** | [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx) | [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx) & [`/production`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx) | Đơn hàng mới chỉ được lấy phần `Tồn Khả Dụng = Tồn Thực Tế - Đã Giữ Chỗ`. Nếu thiếu vật tư, hệ thống tự bật cờ thiếu hàng và tạo yêu cầu mua sắm (`PR`). |
| **5** | **Ràng buộc Công suất Máy CNC & Kiểm định QC** | [`/production`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/production/page.tsx) | [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx) & [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx) | Lệnh SX (`MO`) phải qua bước `QC_PASSED` mới được nhập kho thành phẩm và mở khóa cho phép bộ phận Điều vận xếp xe giao hàng. |
| **6** | **Ràng buộc Tải trọng Đội xe & Tuyến đường (`TMS`)** | [`/settings/fleet`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/settings/fleet/page.tsx) | [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx) | Khi ghép nhiều đơn hàng vào 1 chuyến xe, tổng khối lượng (`Tấn`) và chiều dài thép không được vượt tải trọng/thùng xe đã đăng kiểm. |
| **7** | **Ràng buộc Đối soát 3 Chiều (`PO – Xuất Kho – ePOD`)** | [`/orders`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/orders/page.tsx) + [`/inventory`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/inventory/page.tsx) + [`/trips`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/trips/page.tsx) | [`/finance/reconciliation`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/finance/reconciliation/page.tsx) | Chỉ những chuyến hàng đã có chữ ký `ePOD` và khớp khối lượng phiếu xuất kho thực cân mới được chốt công nợ phải thu và giải phóng hạn mức khi thu tiền. |
| **8** | **Ràng buộc Vị trí & Kích thước Phối cảnh Bản đồ 3D** | [`/departments`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/departments/page.tsx) & [`/`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/app/page.tsx) | [`SagoCampus3DScene.tsx`](file:///c:/Users/Admin/Desktop/SAGO/frontend/src/components/SagoCampus3DScene.tsx) | Tỷ lệ kích thước mô hình 3D gắn cố định theo **9 Ô vị trí (`Slot 0..8`)** trên lưới hình vuông Isometric. Khi kéo-thả đổi chỗ 2 phòng ban, mỗi phòng tự động nhận kích thước chuẩn của ô vị trí mới. |
