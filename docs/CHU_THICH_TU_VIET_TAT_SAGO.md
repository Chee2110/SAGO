# BẢNG CHÚ THÍCH CÁC TỪ VIẾT TẮT & THUẬT NGỮ TRONG HỆ THỐNG SAGO ERP

Tài liệu này giải nghĩa chi tiết toàn bộ **43 từ viết tắt và thuật ngữ nghiệp vụ** xuất hiện trên giao diện, báo cáo và bộ Slide hướng dẫn sử dụng hệ thống **SAGO ERP (Cobalt 5.0)**.

---

## 1. NHÓM TÊN CÁC PHÂN HỆ CỐT LÕI (CORE MODULES)

| Từ Viết Tắt | Tên Tiếng Anh Đầy Đủ | Nghĩa Tiếng Việt & Vai Trò Trong Hệ Thống SAGO | Trang Áp Dụng |
| :--- | :--- | :--- | :--- |
| **ERP** | *Enterprise Resource Planning* | **Hệ thống Hoạch định Nguồn lực Doanh nghiệp**: Nền tảng quản trị hợp nhất toàn bộ các phòng ban trên một cơ sở dữ liệu duy nhất. | Toàn hệ thống |
| **CRM** | *Customer Relationship Management* | **Quản trị Quan hệ Khách hàng**: Quản lý hồ sơ đối tác B2B, mã số thuế, phân hạng đại lý và theo dõi hạn mức công nợ. | `/crm/customers` |
| **CPQ** | *Configure, Price, Quote* | **Cấu hình – Định giá – Báo giá tự động**: Chọn mác thép, nhập kích thước, chọn công đoạn gia công để máy tự tính giá vốn và biên lợi nhuận. | `/crm/quotes`, `/settings/cpq-templates` |
| **OMS** | *Order Management System* | **Hệ thống Quản lý Đơn hàng**: Điều phối vòng đời đơn hàng qua 12 trạng thái chuẩn, hỗ trợ tách/gộp đơn và kiểm tra tồn kho tức thì. | `/orders`, `/orders/create` |
| **MES** | *Manufacturing Execution System* | **Hệ thống Điều hành Sản xuất**: Quản lý lệnh sản xuất dưới xưởng, phân bổ máy cắt/chấn CNC, theo dõi tiến độ và phế liệu theo thời gian thực. | `/production`, `/production/workboard` |
| **WMS** | *Warehouse Management System* | **Hệ thống Quản lý Kho vận**: Quản lý nhập – xuất – tồn kho theo vị trí ô kệ, số lô/cuộn thép và tồn kho kép 2 đơn vị tính. | `/inventory`, `/settings/warehouses` |
| **TMS** | *Transportation Management System* | **Hệ thống Quản lý Vận tải**: Xếp tuyến, ghép đơn hàng theo tải trọng xe tải/đầu kéo, giám sát hành trình GPS và ký nhận giao hàng. | `/trips`, `/trips/map-tracking` |
| **SCF** | *Supply Chain Finance* | **Tài chính Chuỗi cung ứng**: Quản lý dòng tiền thu – chi, tuổi nợ phải thu/phải trả và đối soát công nợ tự động. | `/finance`, `/finance/reconciliation` |

---

## 2. NHÓM KINH DOANH, BÁO GIÁ & ĐƠN HÀNG (SALES & ORDERS)

| Từ Viết Tắt | Tên Tiếng Anh Đầy Đủ | Nghĩa Tiếng Việt & Giải Thích Dễ Hiểu | Trang Áp Dụng |
| :--- | :--- | :--- | :--- |
| **B2B** | *Business-to-Business* | **Giao dịch Doanh nghiệp với Doanh nghiệp**: Khách hàng là các công ty xây dựng, tổng thầu, nhà máy cơ khí, đại lý phân phối lớn. | `/crm/customers`, `/crm/quotes` |
| **PO** | *Purchase Order* | **Đơn Đặt Hàng Mua**: Văn bản/file đơn đặt hàng do Khách hàng gửi cho SAGO (hoặc đơn SAGO đặt mua thép nguyên liệu từ nhà cung cấp). | `/orders/create`, `/finance/reconciliation` |
| **SO** | *Sales Order* | **Đơn Hàng Bán** (ký hiệu `#SO-...`): Mã đơn hàng nội bộ trên hệ thống SAGO sau khi đã tiếp nhận PO của khách hàng. | `/orders` |
| **PR** | *Purchase Requisition* | **Yêu cầu Mua sắm Vật tư**: Phiếu đề nghị Phòng Mua hàng nhập thêm phôi thép khi kho báo thiếu hàng cho sản xuất. | `/inventory`, `/orders` |
| **BOM** | *Bill of Materials* | **Định mức Nguyên vật liệu**: Bảng kê chi tiết các loại thép, phụ kiện, sơn và số lượng cần thiết để chế tạo 1 đơn hàng. | `/crm/quotes`, `/production` |
| **AI PO / OCR** | *Optical Character Recognition* | **Nhận diện Văn bản bằng AI**: Công nghệ đọc file PDF/Ảnh đơn hàng PO hoặc bản vẽ CAD để tự động điền vào bảng hàng hóa, không cần gõ tay. | `/orders/create`, `/chat` |
| **SLA** | *Service Level Agreement* | **Cam kết Thời gian Phục vụ / Giao hàng**: Hạn chót cam kết phải xử lý xong tác vụ hoặc giao hàng tới công trường khách hàng. | `/`, `/dashboard`, `/orders`, `/trips` |

---

## 3. NHÓM SẢN XUẤT, KỸ THUẬT & CHẤT LƯỢNG (MANUFACTURING & QC)

| Từ Viết Tắt | Tên Tiếng Anh Đầy Đủ | Nghĩa Tiếng Việt & Giải Thích Dễ Hiểu | Trang Áp Dụng |
| :--- | :--- | :--- | :--- |
| **MO** | *Manufacturing Order* | **Lệnh Sản Xuất** (ký hiệu `MO-...`): Lệnh giao việc xuống xưởng sản xuất (cắt bao nhiêu tấm, chấn hình gì, chạy trên máy nào). | `/production`, `/production/workboard` |
| **CNC** | *Computer Numerical Control* | **Máy Gia công Cơ khí Tự động**: Các máy cắt Laser Fiber, máy chấn Amada, máy cắt Plasma lập trình bằng máy tính. | `/production`, `/dashboard` |
| **CAD** | *Computer-Aided Design* | **Bản vẽ Kỹ thuật số**: File bản vẽ thiết kế chi tiết cơ khí/kết cấu thép do khách hàng gửi hoặc Phòng Kỹ thuật thiết kế. | `/crm/quotes`, `/orders/create` |
| **OEE** | *Overall Equipment Effectiveness* | **Hiệu suất Thiết bị Tổng thể**: Chỉ số đo lường % công suất hoạt động hiệu quả của dàn máy CNC tại nhà máy (mục tiêu ≥ 85%). | `/dashboard`, `/production` |
| **QC / QA** | *Quality Control / Assurance* | **Kiểm soát & Đảm bảo Chất lượng**: Bộ phận đo đạc, nghiệm thu kích thước, mối hàn, độ dày lớp sơn trước khi cho xuất xưởng. | `/production` |
| **QC_PASSED** | *Quality Control Passed* | **Đạt Chuẩn Kiểm Định QC**: Trạng thái xác nhận lô hàng đã kiểm tra đạt 100%, mở khóa cho phép nhập kho thành phẩm và xếp xe giao. | `/production`, `/trips` |
| **NCR** | *Non-Conformance Report* | **Biên bản Báo lỗi Không phù hợp**: Phiếu ghi nhận hàng gia công bị lỗi (sai kích thước, bong sơn...) yêu cầu xưởng làm lại. | `/`, `/production` |
| **Andon** | *Andon Alert System* | **Hệ thống Báo động Sự cố Xưởng**: Nút bấm khẩn cấp trên màn hình xưởng khi máy CNC hỏng hoặc thiếu phôi, phát cảnh báo đỏ lên trung tâm. | `/production/workboard`, `/dashboard` |
| **R&D** | *Research & Development* | **Nghiên cứu & Phát triển**: Bộ phận nghiên cứu mẫu mã, cải tiến quy trình gia công và kết cấu mới. | `/`, `/departments` |
| **HSE** | *Health, Safety & Environment* | **An toàn Lao động & Môi trường**: Bộ phận giám sát bảo hộ lao động, phòng cháy chữa cháy và môi trường nhà máy. | `/`, `/departments` |

---

## 4. NHÓM KHO VẬN & ĐIỀU PHỐI GIAO NHẬN (INVENTORY & LOGISTICS)

| Từ Viết Tắt | Tên Tiếng Anh Đầy Đủ | Nghĩa Tiếng Việt & Giải Thích Dễ Hiểu | Trang Áp Dụng |
| :--- | :--- | :--- | :--- |
| **SKU** | *Stock Keeping Unit* | **Mã Định danh Vật tư / Hàng hóa**: Mã duy nhất cho từng quy cách thép (VD: Thép tấm SS400 dày 10mm là 1 mã SKU riêng). | `/inventory`, `/settings/items` |
| **Dual-UoM** | *Dual Unit of Measure* | **Đơn vị Tính Kép (2 đơn vị song song)**: Quản lý tồn kho thép đồng thời bằng **Đơn vị đếm (`Tấm / Cây / Cuộn`)** và **Khối lượng cân thực tế (`Kg / Tấn`)**. | `/inventory`, `/settings/items` |
| **ATP** | *Available-to-Promise* | **Tồn kho Khả dụng**: Lượng hàng thực sự còn tự do để nhận đơn mới (`Tồn Khả Dụng = Tồn Thực Tế − Hàng Đã Giữ Chỗ`). | `/inventory`, `/orders/create` |
| **Allocated** | *Allocated / Reserved Stock* | **Hàng Đã Giữ Chỗ**: Lượng vật tư trong kho đã bị khóa lại để dành riêng cho các đơn hàng đã duyệt, đơn khác không lấy chồng lên được. | `/inventory`, `/orders` |
| **ROP** | *Reorder Point* | **Điểm Đặt hàng lại (Tồn kho An toàn tối thiểu)**: Ngưỡng số lượng cảnh báo; khi tồn kho tụt xuống chạm mức ROP thì phải mua bù ngay. | `/dashboard`, `/inventory`, `/settings/items` |
| **Bin Location** | *Storage Bin Location* | **Vị trí Ô Kệ trong Kho**: Địa chỉ chính xác nơi đặt cuộn thép/kiện hàng trong kho (VD: `Kệ A1-04`, `Bãi C2`). | `/inventory`, `/settings/warehouses` |
| **GIS / GPS** | *Geographic Information / Global Positioning System* | **Bản đồ Địa lý & Định vị Vệ tinh**: Hệ thống theo dõi tọa độ, hướng di chuyển và vận tốc thực tế của đội xe tải trên bản đồ vệ tinh. | `/dashboard`, `/trips/map-tracking` |
| **ETA** | *Estimated Time of Arrival* | **Giờ Dự kiến Đến nơi**: Thời điểm dự kiến xe tải sẽ tới công trường khách hàng dựa trên vận tốc và quãng đường hiện tại. | `/dashboard`, `/trips` |
| **OTD / OTIF** | *On-Time Delivery / On-Time In-Full* | **Giao hàng Đúng hạn & Đủ số lượng**: Chỉ số đo lường uy tín vận chuyển (tỷ lệ % chuyến xe giao đúng giờ cam kết). | `/dashboard`, `/trips` |
| **ePOD** | *Electronic Proof of Delivery* | **Biên bản Giao hàng Điện tử**: Bằng chứng giao hàng thành công gồm ảnh chụp hạ hàng tại công trường, số cân thực tế và chữ ký điện tử của khách. | `/trips`, `/finance/reconciliation` |

---

## 5. NHÓM TÀI CHÍNH, QUẢN TRỊ & BẢO MẬT (FINANCE & ADMIN)

| Từ Viết Tắt | Tên Tiếng Anh Đầy Đủ | Nghĩa Tiếng Việt & Giải Thích Dễ Hiểu | Trang Áp Dụng |
| :--- | :--- | :--- | :--- |
| **3-Way Match** | *Three-Way Matching* | **Đối soát 3 Chiều tự động**: Quy tắc kế toán chỉ chốt công nợ và xuất hóa đơn khi khớp đủ 3 chứng từ: **(1) Đơn hàng PO – (2) Phiếu Xuất Kho – (3) Biên bản giao ePOD**. | `/finance/reconciliation` |
| **AR / AP** | *Accounts Receivable / Payable* | **Công nợ Phải thu (`AR`) & Phải trả (`AP`)**: Tiền khách hàng đang nợ SAGO (`AR`) và tiền SAGO nợ nhà cung cấp phôi thép (`AP`). | `/finance`, `/crm/customers` |
| **Aging** | *Accounts Receivable Aging* | **Báo cáo Tuổi nợ**: Phân loại các khoản nợ theo thời gian (*Trong hạn, Quá hạn 1–30 ngày, Quá hạn > 30 ngày*) để nhắc thu hồi nợ. | `/finance` |
| **VAT** | *Value-Added Tax* | **Thuế Giá trị Gia tăng**: Thuế suất trên hóa đơn đỏ/hóa đơn điện tử (thường là 8% hoặc 10%). | `/crm/quotes`, `/finance` |
| **KPI** | *Key Performance Indicator* | **Chỉ số Đánh giá Hiệu quả Công việc**: Các con số đo lường kết quả vận hành của từng bộ phận. | `/`, `/dashboard` |
| **RBAC** | *Role-Based Access Control* | **Phân quyền theo Vai trò Chức danh**: Cơ chế bảo mật quy định nhân viên thuộc phòng nào chỉ nhìn thấy và bấm được các chức năng được cấp phép. | `/settings/roles`, `/settings/users` |
| **Audit Logs** | *Security Audit Trail Logs* | **Nhật ký Kiểm toán Bảo mật**: Sổ nhật ký tự động ghi lại mọi thao tác nhạy cảm (ai sửa giá, ai duyệt công nợ, sửa từ số nào sang số nào, lúc mấy giờ, IP nào). | `/settings/audit-logs` |
| **API** | *Application Programming Interface* | **Cổng Kết nối Tích hợp Tự động**: Cầu nối truyền dữ liệu giữa SAGO với phần mềm Hóa đơn điện tử, Ngân hàng, Cầu cân điện tử và Thiết bị GPS. | `/settings/integrations` |

