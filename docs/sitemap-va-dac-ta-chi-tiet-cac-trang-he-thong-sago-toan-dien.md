# SITEMAP VÀ ĐẶC TẢ CHI TIẾT CÁC MÀN HÌNH HỆ THỐNG SAGO (BẢN TOÀN DIỆN NHẤT)
## Enterprise Intelligent Supply Chain & Operations Platform (SAGO Ecosystem)
*Phiên bản: 2.2 (Bản chuẩn hóa toàn diện sau phản biện: Bổ sung Báo cáo, Thông báo, Gộp/Tách đơn, Tích hợp, Gắn nhãn P0-P3, Cấu hình CPQ Engine & Đồng bộ Enum Trạng thái với Setting v2.2) · Ngày ban hành: 19/10/2026*
*Tài liệu tổng hợp và đồng bộ từ: Tài liệu Kiến trúc & Lộ trình (PDF/MD), Ma trận Chức năng Excel (116+ tính năng & 14 tính năng cốt lõi), và Phân tích giao diện 5 bề mặt.*

---

## MỤC LỤC TỔNG QUAN
1. [QUY CHUẨN ĐẶC TẢ & HỆ THỐNG GIAO DIỆN (DESIGN SYSTEM & SPECS STANDARD)](#1-quy-chuẩn-đặc-tả--hệ-thống-giao-diện)
2. [MA TRẬN PHÂN QUYỀN MÀN HÌNH THEO VAI TRÒ & MỨC ƯU TIÊN P0-P3 (RBAC MATRIX)](#2-ma-trận-phân-quyền-màn-hình-theo-vai-trò-rbac-screen-access-matrix)
3. [SƠ ĐỒ TRẠNG THÁI & LUỒNG LIÊN KẾT LIÊN TRANG (SYSTEM STATE MACHINES)](#3-sơ-đồ-trạng-thái--luồng-liên-kết-liên-trang)
4. [PHÂN HỆ I: NỀN TẢNG CHUNG & ĐIỀU HÀNH TỔNG THỂ (CONTROL TOWER & CORE)](#4-phân-hệ-i-nền-tảng-chung--điều-hành-tổng-thể)
5. [PHÂN HỆ II: THƯƠNG MẠI & KINH DOANH (CRM, BÁO GIÁ CPQ & ĐƠN HÀNG OMS)](#5-phân-hệ-ii-thương-mại--kinh-doanh)
6. [PHÂN HỆ III: KỸ THUẬT R&D, BẢN VẼ AI & BOM ĐỘNG (CAD/BOM ENGINE)](#6-phân-hệ-iii-kỹ-thuật-rd-bản-vẽ-ai--bom-động)
7. [PHÂN HỆ IV: QUẢN LÝ KHO THÔNG MINH (WMS & DUAL UOM)](#7-phân-hệ-iv-quản-lý-kho-thông-minh)
8. [PHÂN HỆ V: SẢN XUẤT XƯỞNG, ROUTING, QA/QC & BẢO TRÌ CMMS (MES & SHOPFLOOR)](#8-phân-hệ-v-sản-xuất-xưởng-routing-qaqc--bảo-trì-cmms)
9. [PHÂN HỆ VI: ĐIỀU PHỐI VẬN CHUYỂN, ĐỘI XE & ĐỐI SOÁT (TMS & FLEET)](#9-phân-hệ-vi-điều-phối-vận-chuyển-đội-xe--đối-soát)
10. [PHÂN HỆ VII: MUA HÀNG & QUẢN LÝ NHÀ CUNG CẤP (PROCUREMENT & SRM)](#10-phân-hệ-vii-mua-hàng--quản-lý-nhà-cung-cấp)
11. [PHÂN HỆ VIII: CỔNG TỰ PHỤC VỤ ĐỐI TÁC (PORTALS & RMA)](#11-phân-hệ-viii-cổng-tự-phục-vụ-đối-tác)
12. [PHÂN HỆ IX: ĐẶC TẢ CHI TIẾT ỨNG DỤNG DI ĐỘNG TÀI XẾ (FLUTTER MOBILE APP)](#12-phân-hệ-ix-đặc-tả-chi-tiết-ứng-dụng-di-động-tài-xế)
13. [PHÂN HỆ X: ĐẶC TẢ CHI TIẾT MÀN HÌNH HIỆN TRƯỜNG (TABLET XƯỞNG & PDA KHO)](#13-phân-hệ-x-đặc-tả-chi-tiết-màn-hình-hiện-trường)
14. [PHÂN HỆ XI: CÔNG NGHỆ NÂNG CAO, IOT, ESG & TÀI CHÍNH SCF (GIAI ĐOẠN 4 & 5)](#14-phân-hệ-xi-công-nghệ-nâng-cao-iot-esg--tài-chính-scf)
15. [PHÂN HỆ XII: BÁO CÁO, PHÂN TÍCH BI & THÔNG BÁO TẬP TRUNG (REPORTS & NOTIFICATIONS HUB)](#phân-hệ-xii-báo-cáo-phân-tích-bi--thông-báo-tập-trung)
16. [LỘ TRÌNH THIẾT KẾ FIGMA & PHÂN KỲ TRIỂN KHAI MVP CHỐT DỨT ĐIỂM](#15-lộ-trình-thiết-kế-figma--phân-kỳ-triển-khai)

---

## 1. QUY CHUẨN ĐẶC TẢ & HỆ THỐNG GIAO DIỆN

### 1.1. Cấu trúc 5 bề mặt hiển thị (Surfaces):
1. **Web Control Tower (Desktop 1920x1080 / Responsive):** Bảng điều khiển trung tâm, mật độ thông tin cao (High Density, Low Noise), font số liệu cố định `tabular-nums`. Mặc định Dark Slate `#0B0F17` cho Điều phối/Kỹ thuật, Light Clean cho Kinh doanh/Kế toán.
2. **Web Kỹ thuật Dual-Screen (Desktop đa màn hình/Wide 21:9):** Tỷ lệ 50:50 hoặc 60:40 (Trái: Canvas bản vẽ CAD/PDF zoom-pan; Phải: Bảng BOM phân rã chi tiết).
3. **Màn hình Tablet Phân xưởng (10–12 inch, cảm ứng, ngang):** Chạy trình duyệt Web Tablet full-screen hoặc Flutter/React Native. Nút bấm ≥ 48px, độ tương phản cao, thao tác được khi đeo găng tay.
4. **Ứng dụng PDA Cầm tay (Smartphone Android/iOS hoặc máy PDA Zebra/Honeywell):** Màn hình dọc, giao diện tối giản, tích hợp camera quét Barcode/QR siêu tốc, phản hồi rung và âm thanh beeps.
5. **Ứng dụng Di động Tài xế (Flutter Mobile):** Thiết kế Offline-First, nút bấm to bản, định vị GPS chạy nền tiết kiệm pin, tích hợp camera chụp ảnh bằng chứng giao hàng (POD) và chữ ký điện tử.

### 1.2. Bảng mã màu ngữ nghĩa trạng thái (Semantic Colors):
* 🟢 **Success Emerald (`#10B981`):** Đơn đủ tồn kho, QC đạt chuẩn, Lái xe đúng tiến độ, Máy đang chạy bình thường.
* 🟡 **Warning Amber (`#F59E0B`):** Chờ phê duyệt, Cần đối soát thủ công, Tồn kho chạm ngưỡng an toàn, Lệch cước nhẹ.
* 🔴 **Danger Rose (`#F43F5E`):** Thiếu vật tư khi vào chuyền, Chuyến xe nguy cơ trễ hạn SLA, Máy dừng sự cố (Downtime), Giao hàng thất bại.
* 🟣 **AI Indigo (`#6366F1`) & AI Cyan (`#06B6D4`):** Đề xuất tự động từ AI (Bóc tách CAD, gợi ý xếp xe VRP, dự báo nhu cầu), cần con người bấm duyệt (Human-in-the-loop).

---

## 2. MA TRẬN PHÂN QUYỀN MÀN HÌNH THEO VAI TRÒ (RBAC SCREEN ACCESS MATRIX)

### 2.1. Chuẩn hóa 8 vai trò RBAC hệ thống (Mở rộng & Ánh xạ từ 4 vai trò Excel)
Nhằm thống nhất rạch ròi giữa 4 vai trò quản lý cấp cao trong file Excel và nhu cầu vận hành thực tế tại nhà máy cơ khí/chuỗi cung ứng SAGO, hệ thống chuẩn hóa **8 vai trò RBAC** theo bảng đối chiếu minh bạch:

| Vai trò gốc trong Excel | Vai trò Chuẩn hóa SAGO RBAC | Mã vai trò | Phạm vi tác nghiệp & Quyền hạn chính |
|---|---|:---:|---|
| **Admin** | Quản trị viên Toàn quyền / Ban Giám đốc | **ADM** | Toàn quyền cấu hình Master Data, phân quyền, duyệt vượt cấp, xem toàn bộ chỉ số BI. |
| **Warehouse Staff** | Quản lý Kho & Nhân viên Kho hiện trường | **WHS** | Thao tác nhập/xuất kho, kiểm kê, định vị ô kệ trên Web và cầm máy PDA quét Barcode/QR. |
| **Driver** | Tài xế Vận tải & Nhân viên Giao vận | **DRV** | Sử dụng App Mobile Flutter nhận chuyến, định vị GPS lộ trình, chụp ảnh giao hàng POD và ký nhận. |
| **Manager** *(Gộp chung trong Excel)* | **Khối Kinh doanh & Dịch vụ Khách hàng** | **SAL** | Quản lý khách hàng CRM, tạo Báo giá CPQ tính giá động, lên đơn hàng OMS, gộp/tách đơn. |
|  | **Kỹ thuật R&D & Thiết kế Bản vẽ** | **ENG** | Quản lý thư viện bản vẽ CAD, bóc tách bảng kê vật tư BOM trên Dual-Screen, quản lý ECO. |
|  | **Quản đốc Xưởng, Điều độ & Thợ máy** | **PRD** | Điều độ lệnh sản xuất MO trên lịch Gantt, thao tác Tablet phân xưởng, giám sát OEE, QC & CMMS. |
|  | **Điều phối Đội xe & Vận chuyển** | **DSP** | Gom đơn lập chuyến xe TMS, phân tài xế, giám sát radar GPS thời gian thực và quyết toán cước. |
| *(Mở rộng đối tác)* | **Cổng Tự phục vụ Đối tác ngoài** | **PRT** | Khách hàng B2B tra cứu tiến độ đơn/tải CO-CQ; Nhà cung cấp xác nhận PO và in tem nhãn. |

### 2.2. Ma trận Phân quyền Truy cập Màn hình & Mức độ Ưu tiên Triển khai (P0 - P3)

* **P0 (Bắt buộc / Cốt lõi MVP):** Phải có ngay trong Sprint 1–4 để hệ thống chạy được luồng đơn - kho - xe - POD.
* **P1 (Quan trọng / Core Manufacturing & BI):** Triển khai trong Sprint 5–8 để hoàn thiện bóc tách CAD, xưởng MES, báo cáo và phê duyệt.
* **P2 (Nâng cao / Automation & Integration):** Tích hợp sàn TMĐT, 3PL, EDI, dự báo nhu cầu AI.
* **P3 (Tương lai / Deep-tech):** IoT telemetry, Vision AI, ESG carbon, chuỗi lạnh.

| Phân hệ / Nhóm màn hình | Tuyến đường (Route Path) | Ưu tiên | ADM | SAL | ENG | WHS | PRD | DSP | DRV | PRT |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Dashboard Tổng quan Control Tower** | `/dashboard` | **P0** | ✅ Full | 👁️ Xem | 👁️ Xem | 👁️ Xem | 👁️ Xem | 👁️ Xem | ❌ | ❌ |
| **Trung tâm Thông báo & Cảnh báo** | `/notifications` | **P0** | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | 👁️ Xem | 👁️ Xem |
| **Quản lý Khách hàng & CRM Hub** | `/crm/customers` | **P0** | ✅ Full | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Danh sách & Tạo Báo giá (CPQ)** | `/crm/quotes`, `/crm/quotes/create` | **P1** | ✅ Full | ✅ Full | 👁️ Xem | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Quản lý Đơn hàng (OMS Hub)** | `/orders`, `/orders/[id]` | **P0** | ✅ Full | ✅ Full | 👁️ Xem | 👁️ Xem | 👁️ Xem | 👁️ Xem | ❌ | ❌ |
| **Tạo Đơn hàng & Đọc PO tự động** | `/orders/create` | **P0** | ✅ Full | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Gộp & Tách đơn hàng thông minh** | `/orders/split-merge` | **P0** | ✅ Full | ✅ Full | ❌ | ❌ | ❌ | 👁️ Xem | ❌ | ❌ |
| **Bản vẽ & Soi Dual-Screen Review**| `/drawings`, `/drawings/[id]/review` | **P1** | ✅ Full | 👁️ Xem | ✅ Full | ❌ | 👁️ Xem | ❌ | ❌ | ❌ |
| **Tồn kho Đơn vị kép & Nhập/Xuất WMS**| `/inventory/stock`, `/inventory/inbound`, `/inventory/outbound` | **P0** | ✅ Full | 👁️ Xem | ❌ | ✅ Full | 👁️ Xem | ❌ | ❌ | ❌ |
| **Điều chuyển Kho & Kiểm kê chu kỳ** | `/inventory/transfers`, `/inventory/stocktaking` | **P1** | ✅ Full | ❌ | ❌ | ✅ Full | ❌ | ❌ | ❌ | ❌ |
| **Chi phí Lưu kho & Dự báo Nhu cầu AI**| `/inventory/costs`, `/inventory/forecast-ai` | **P1-P2** | ✅ Full | 👁️ Xem | ❌ | ✅ Full | ❌ | ❌ | ❌ | ❌ |
| **PDA Quét mã Kho (Mobile Web/App)**| `/pda/scan`, `/pda/inbound`, `/pda/pick`| **P0** | ✅ Full | ❌ | ❌ | ✅ Full | ❌ | ❌ | ❌ | ❌ |
| **Lệnh sản xuất MO & Lịch Gantt** | `/manufacturing/orders`, `/manufacturing/dispatcher` | **P1** | ✅ Full | ❌ | 👁️ Xem | 👁️ Xem | ✅ Full | ❌ | ❌ | ❌ |
| **Tablet Xưởng cho Thợ máy** | `/shopfloor/terminal` | **P1** | ❌ | ❌ | ❌ | ❌ | ✅ Full | ❌ | ❌ | ❌ |
| **Kiểm soát Chất lượng & Quản lý Lỗi**| `/quality`, `/quality/defects`, `/quality/reports` | **P1** | ✅ Full | ❌ | 👁️ Xem | 👁️ Xem | ✅ Full | ❌ | ❌ | ❌ |
| **Cổng QR Nguồn gốc Chất lượng** | `/quality/verify/[lot_id]` | **P1** | 👁️ Xem | 👁️ Xem | 👁️ Xem | 👁️ Xem | 👁️ Xem | ❌ | ❌ | ✅ Full |
| **Bảo trì Thiết bị & Khuôn CMMS** | `/maintenance` | **P2** | ✅ Full | ❌ | ❌ | ❌ | ✅ Full | ❌ | ❌ | ❌ |
| **Quản lý Xe & Tài xế Fleet** | `/fleet/vehicles`, `/fleet/drivers` | **P0** | ✅ Full | ❌ | ❌ | 👁️ Xem | ❌ | ✅ Full | ❌ | ❌ |
| **Gom chuyến & Danh sách Chuyến TMS**| `/trips/create`, `/trips` | **P0** | ✅ Full | ❌ | ❌ | 👁️ Xem | ❌ | ✅ Full | ❌ | ❌ |
| **Bản đồ Radar GPS Realtime** | `/trips/map-tracking` | **P0** | ✅ Full | 👁️ Xem | ❌ | 👁️ Xem | ❌ | ✅ Full | ❌ | ❌ |
| **Mobile App Tài xế & POD Điện tử** | *Flutter Native App (DRV-01 đến 08)*| **P0** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ Full | ❌ |
| **Tra cứu POD & Đối soát Cước/COD** | `/trips/pod`, `/trips/reconciliation` | **P0** | ✅ Full | 👁️ Xem | ❌ | 👁️ Xem | ❌ | ✅ Full | ❌ | ❌ |
| **Mua hàng PR/PO & Hợp đồng NCC** | `/procurement/*`, `/srm/*` | **P1** | ✅ Full | ❌ | 👁️ Xem | 👁️ Xem | ❌ | ❌ | ❌ | ❌ |
| **AI Đối soát Hóa đơn NCC 3 bên** | `/procurement/ocr-matching` | **P2** | ✅ Full | ❌ | ❌ | 👁️ Xem | ❌ | ❌ | ❌ | ❌ |
| **Portal Đối tác Khách hàng & NCC** | `/portal/customer`, `/portal/vendor`, `/portal/rma` | **P2** | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ Full |
| **Báo cáo Phân tích Logistics & Vận hành**| `/reports/logistics`, `/reports/operations` | **P1** | ✅ Full | 👁️ Xem | ❌ | 👁️ Xem | 👁️ Xem | 👁️ Xem | ❌ | ❌ |
| **Cấu hình CPQ, Formula & Bảng giá** | `/settings/cpq-templates`, `/settings/formula-engine`, `/settings/pricing-policies`, `/settings/custom-fields` | **P1** | ✅ Full | 👁️ Xem | 👁️ Xem | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Hệ thống & Tự động phân bổ đơn** | `/settings/allocation-rules`, `/settings/notifications` | **P1** | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Cổng Tích hợp 3PL, TMĐT, ERP & EDI**| `/settings/integrations` | **P2** | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Cấu hình Master Data & Audit Logs**| `/settings/items`, `/settings/users`, `/settings/audit-logs` | **P0** | ✅ Full | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## 3. SƠ ĐỒ TRẠNG THÁI & LUỒNG LIÊN KẾT LIÊN TRANG (SYSTEM STATE MACHINES)

### 3.1. Vòng đời Đơn hàng Chuẩn hóa (Single Source of Truth Order Lifecycle):
Đồng bộ 100% với Bộ mã Enum kỹ thuật của tài liệu `SETTING_CUSTOMIZE v2.2`, kết nối liền mạch từ Báo giá CPQ $\rightarrow$ Đơn hàng OMS $\rightarrow$ Kho WMS $\rightarrow$ Xưởng MES $\rightarrow$ Vận tải TMS $\rightarrow$ POD:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Tạo thủ công, Đọc PO AI hoặc Khách gửi
    DRAFT --> PENDING_REVIEW : Gửi duyệt giá / Kỹ sư nhận bóc tách bản vẽ
    PENDING_REVIEW --> DRAFT : Từ chối duyệt (Mở khóa sửa, không giữ kho)
    PENDING_REVIEW --> CONFIRMED : Phê duyệt thành công & Đã xác nhận nộp cọc
    
    CONFIRMED --> STOCK_CHECKING : Tự động kiểm tra tồn kho nguyên vật liệu
    
    state STOCK_CHECKING {
        [*] --> RESERVED : Đủ 100% tồn kho khả dụng (Khóa giữ tồn)
        [*] --> SHORTAGE : Thiếu phôi liệu (Tự động sinh PR Mua hàng)
    }
    
    RESERVED --> IN_PRODUCTION : Phát hành Lệnh sản xuất MO cho xưởng
    IN_PRODUCTION --> PRODUCED : Xưởng gia công xong & Nghiệm thu OQC đạt chuẩn
    PRODUCED --> STAGED_FOR_DELIVERY : Nhập kho thành phẩm, tạo Pick-list xuất
    STAGED_FOR_DELIVERY --> IN_TRANSIT : Gom vào Chuyến xe TMS & Tài xế xuất phát
    
    IN_TRANSIT --> DELIVERED : Giao thành công, Khách ký nhận điện tử & Chụp ảnh POD
    IN_TRANSIT --> DELIVERY_FAILED : Giao thất bại (Khách vắng mặt / Sai hẹn)
    DELIVERY_FAILED --> STAGED_FOR_DELIVERY : Nhập kho tạm & Xếp chuyến giao lại
    
    DELIVERED --> COMPLETED : Kế toán đối soát xong 100% cước xe & tiền COD
    COMPLETED --> [*]
    
    DRAFT --> CANCELLED : Hủy đơn trước khi duyệt
    PENDING_REVIEW --> CANCELLED : Khách hủy giao dịch
    CANCELLED --> [*]
```

### 3.2. Vòng đời Chuyến xe Vận chuyển (Trip Lifecycle):
```mermaid
stateDiagram-v2
    [*] --> DRAFT_TRIP : Gom 5-10 đơn cùng cung đường
    DRAFT_TRIP --> DISPATCHED : Gán xe tải, tài xế & thời gian ETA
    DISPATCHED --> LOADING : Xe vào cửa xuất kho, PDA quét kiểm tra
    LOADING --> IN_TRANSIT : Bắt đầu hành trình, GPS bật 30s/lần
    IN_TRANSIT --> PARTIALLY_DELIVERED : Hoàn thành một số điểm giao
    PARTIALLY_DELIVERED --> IN_TRANSIT : Tiếp tục đi đến điểm tiếp theo
    IN_TRANSIT --> ALL_DELIVERED : Đã giao hết các điểm dừng
    ALL_DELIVERED --> RECONCILED : Tài xế về bãi, nộp COD & quyết toán cước
    RECONCILED --> [*]
```

---

## 4. PHÂN HỆ I: NỀN TẢNG CHUNG & ĐIỀU HÀNH TỔNG THỂ

### Trang 1.1: Đăng nhập & Xác thực người dùng
* **URL:** `/auth/login`
* **Mục đích:** Xác thực danh tính người dùng theo vai trò, phân luồng đúng không gian làm việc.
* **Bố cục & Khối nội dung:**
  * Bên trái: Banner thương hiệu SAGO, slogan "Enterprise Intelligent Supply Chain OS", hình minh họa 3D chuỗi cung ứng hiện đại.
  * Bên phải: Form đăng nhập (Email/Tên đăng nhập, Mật khẩu, Checkbox "Ghi nhớ đăng nhập", Nút "Đăng nhập", Liên kết "Quên mật khẩu").
  * Tích hợp đăng nhập nhanh SSO (Single Sign-On qua Google Workspace / Microsoft Entra ID cho tài khoản doanh nghiệp).
* **Hành động & Xử lý:**
  * Validate email chuẩn, mã hóa mật khẩu phía client trước khi gửi payload.
  * Phản hồi lỗi trực quan: Tài khoản bị khóa, sai thông tin hoặc tài khoản chưa cấp quyền.
  * Khi thành công: Lưu JWT / Refresh Token vào HttpOnly Cookie, chuyển hướng sang `/dashboard` hoặc `/shopfloor/terminal` tùy theo Role.

---

### Trang 1.2: Control Tower Dashboard (Trung tâm Điều hành 360°)
* **URL:** `/dashboard`
* **Mục đích:** Bảng chỉ huy trực quan thời gian thực toàn bộ chuỗi cung ứng: Đơn hàng, Tồn kho, Máy xưởng, Xe giao vận và Cảnh báo AI.
* **Bố cục & Khối nội dung:**
  * **Thanh Header:** Lọc phạm vi dữ liệu (Theo Ngày/Tuần/Tháng, Theo Nhà máy/Kho chi nhánh), Nút xuất báo cáo nhanh PDF/Excel.
  * **Hàng thẻ KPI chỉ báo nhanh (Stat Cards):**
    1. *Đơn hàng đang xử lý:* Số lượng đơn, % thay đổi so với tuần trước, thanh phân bổ trạng thái (Đang bóc tách, Đang sản xuất, Đang giao).
    2. *Cảnh báo nguy cơ trễ SLA:* Số đơn và số chuyến xe trễ (tô màu Rose `#F43F5E`), thời gian trễ trung bình.
    3. *Hiệu suất tổng thể thiết bị xưởng (OEE):* Chỉ số OEE trung bình toàn nhà máy, số máy đang chạy / số máy dừng sự cố.
    4. *Tỷ lệ giao hàng đúng hạn (OTD):* Đạt bao nhiêu % so với cam kết SLA khách hàng (Mục tiêu ≥ 95%).
    5. *Tồn kho khả dụng & Cảnh báo an toàn:* Số lượng SKU chạm ngưỡng tồn an toàn (Màu Amber `#F59E0B`).
  * **Vùng bản đồ điều phối thu nhỏ (Mini Fleet Radar):** Bản đồ số thể hiện vị trí các xe đang chạy ngoài đường, marker nhấp nháy đỏ với xe có nguy cơ giao trễ > 30 phút.
  * **Bảng danh sách sự kiện khẩn cấp (Operations Alert Feed):** AI tự động bắt điểm nghẽn (Thiếu vật tư đơn gấp #SO-1082, Xe #51C-9821 bị kẹt phà, Máy dập M04 báo dừng lỗi bạc đạn).
* **Hành động tương tác:**
  * Bấm vào bất kỳ thẻ KPI nào để chuyển trực tiếp sang trang danh sách tương ứng đã được lọc sẵn dữ liệu.
  * Bấm vào cảnh báo khẩn cấp để mở Drawer xem chi tiết và nút hành động nhanh (Đổi nhà xe, Điều chuyển kho, Tạo lệnh sửa chữa).

---

### Trang 1.3: Quản lý Người dùng, Vai trò & Phân quyền RBAC
* **URL:** `/settings/users`
* **Mục đích:** Quản lý toàn bộ tài khoản nhân sự trong hệ sinh thái SAGO, cấp phát quyền hạn theo ma trận chức năng.
* **Bố cục:**
  * Thanh công cụ: Tìm kiếm theo tên/email/mã nhân viên, Lọc theo Phòng ban (Kinh doanh, Kỹ thuật, Kho, Xưởng, Xe), Lọc theo Trạng thái (Hoạt động, Bị khóa). Nút CTA "Thêm người dùng mới".
  * Bảng dữ liệu (TanStack Table): Avatar, Họ tên, Email, Số điện thoại, Phòng ban, Vai trò chính (Role Badge), Trạng thái (Switch bật/tắt kích hoạt), Đăng nhập gần nhất, Cột thao tác (Sửa, Đổi mật khẩu, Khóa).
* **Modals / Drawers đi kèm:**
  * *Modal Thêm/Sửa Người dùng:* Form thông tin cá nhân, chọn Phòng ban, chọn Vai trò, chọn Kho/Nhà máy trực thuộc.
  * *Drawer Phân quyền Chi tiết (Granular Permission):* Cấu hình quyền Xem, Tạo, Sửa, Xóa, Phê duyệt cho từng phân hệ nghiệp vụ cụ thể.

---

### Trang 1.4: Cấu hình Master Data & Danh mục Vật tư (SKU Core)
* **URL:** `/settings/items`
* **Mục đích:** Quản lý danh mục vật tư gốc của toàn hệ thống, áp dụng kiến trúc Đơn vị tính kép (Dual UoM).
* **Bố cục:**
  * Bộ lọc chuyên sâu: Nhóm vật tư (Thép tấm, Thép hình, Ốc vít, Linh kiện phụ trợ, Thành phẩm), Mác thép (SS400, SUS304, Q235...), Trạng thái kinh doanh.
  * Bảng Master Data: Mã SKU, Tên quy chuẩn kỹ thuật, Mác thép/Vật liệu, Quy cách (Dài × Rộng × Dày), **Đơn vị thương mại (Cây/Tấm/Kiện)**, **Đơn vị tính trọng lượng (Kg/Tấn)**, Hệ số quy đổi tiêu chuẩn, Tồn an toàn tối thiểu, Bảng giá gốc, Thao tác.
* **Modal đi kèm:**
  * *Modal Tạo/Sửa Vật tư:* Khai báo tên quy chuẩn, các tên gọi đồng nghĩa (để phục vụ thuật toán AI Fuzzy Matching), tỷ trọng vật liệu ($g/cm^3$), nhà cung cấp mặc định.

---

### Trang 1.5: Nhật ký Kiểm toán Hệ thống (Audit Logs) - [P0]
* **URL:** `/settings/audit-logs`
* **Mục đích:** Lưu vết bất biến 100% các thao tác trọng yếu (Duyệt đơn, sửa BOM, xuất kho, xóa chuyến) phục vụ bảo mật và truy vết sai phạm.
* **Bố cục:**
  * Bộ lọc: Thời gian (Range picker), Người thực hiện, Nhóm nghiệp vụ (Đơn hàng, Kho, Xe, Bản vẽ), Loại hành động (CREATE, UPDATE, DELETE, APPROVE, OVERRIDE).
  * Bảng nhật ký: Dấu thời gian (Timestamp chuẩn ISO), Tên tài khoản & IP, Hành động thực hiện, Mã đối tượng (Entity ID), Bản ghi trước khi đổi (Old Value) vs Bản ghi sau khi đổi (New Value) hiển thị dạng JSON Diff trực quan.

---

### Trang 1.6: Quy tắc Tự động Phân bổ Đơn theo Kho & Tuyến xe (Smart Allocation Rules) - [P1]
* **URL:** `/settings/allocation-rules`
* **Mục đích:** Tự động hóa khâu phân bổ đơn hàng về kho xuất gần nhất và tự động gán gợi ý chuyến xe phù hợp, giảm 80% công tác điều phối thủ công.
* **Bố cục & Cấu hình:**
  * **Quy tắc phân bổ Kho:** Ưu tiên kho có khoảng cách địa lý gần công trình nhất $\rightarrow$ Nếu kho gần hết tồn kho khả dụng thì tự động chuyển sang kho dự phòng hoặc tự động tạo Lệnh điều chuyển nội bộ.
  * **Quy tắc gợi ý Phương tiện:** Dựa trên tổng tải trọng và kích thước hàng (chiều dài thép cây $\ge 6m$ bắt buộc phân bổ xe đầu kéo hoặc xe tải thùng dài $\ge 6.2m$).
  * Cờ kích hoạt chế độ "Tự động phân bổ hoàn toàn (Auto-assign)" hoặc "Đề xuất gợi ý cho Dispatcher bấm duyệt (Human-in-the-loop)".

---

### Trang 1.7: Cổng Tích hợp Đối tác 3PL, Sàn TMĐT & ERP/EDI (Integration Hub) - [P2]
* **URL:** `/settings/integrations`
* **Mục đích:** Quản lý kết nối API hai chiều với các hệ sinh thái bên ngoài để tiếp nhận đơn và đẩy thông tin giao vận.
* **Bố cục các Tab kết nối:**
  * **Tab 1 - Đơn vị vận chuyển 3PL:** Kết nối Giao Hàng Nhanh (GHN), Giao Hàng Tiết Kiệm (GHTK), Viettel Post qua API Token. Tự động đẩy đơn, in vận đơn chuẩn hãng và đồng bộ trạng thái giao hàng.
  * **Tab 2 - Sàn Thương mại Điện tử:** Đồng bộ đơn hàng đa kênh từ TikTok Shop, Shopee, Lazada về trung tâm OMS SAGO theo thời gian thực (Webhook).
  * **Tab 3 - Hệ thống Kế toán / ERP bên ngoài:** Đồng bộ dữ liệu hóa đơn, công nợ sang SAP, Odoo, Bravo, MISA qua chuẩn REST API.
  * **Tab 4 - Cổng trao đổi dữ liệu điện tử EDI:** Hỗ trợ chuẩn EDIFACT / ANSI X12 (EDI 850 - Purchase Order, EDI 856 - ASN Ship Notice, EDI 810 - Invoice) phục vụ giao thương với các tập đoàn FDI lớn.

---

### Trang 1.8: Cấu hình Kênh Thông báo & Mẫu tin Đa kênh (Notification Settings) - [P1]
* **URL:** `/settings/notifications`
* **Mục đích:** Thiết lập ngưỡng kích hoạt và cấu hình tài khoản gửi tin nhắn cảnh báo đa kênh cho toàn bộ sự kiện chuỗi cung ứng.
* **Bố cục:**
  * Khai báo kết nối kênh: Email SMTP/SendGrid, SMS Brandname Viettel/FPT, Zalo ZNS API, Web Push Firebase (FCM).
  * Ma trận sự kiện & Kênh thông báo:
    * *Đơn hàng thiếu vật tư khẩn cấp (P0):* Bắn Push App Quản lý + Gửi Zalo ZNS cho Trưởng phòng Mua hàng.
    * *Cảnh báo xe có nguy cơ trễ SLA > 30 phút:* Bắn cảnh báo âm thanh beeps trên Web Control Tower + SMS cho Điều phối viên.
    * *Xác nhận đơn & Nhận tiền cọc:* Tự động gửi Email/Zalo đính kèm PDF chứng từ cho khách hàng.
    * *Hoàn thành giao hàng POD:* Bắn thông báo Zalo ZNS kèm link xem ảnh và chữ ký cho người đặt hàng.

---

### Trang 1.9: Cấu hình Mẫu Dự toán CPQ & Cột Động (CPQ Estimation Templates & Dynamic Columns) - [P1]
* **URL:** `/settings/cpq-templates`
* **Mục đích:** Đồng bộ trực tiếp với Module 04 & Module 05 của tài liệu `SETTING_CUSTOMIZE v2.2`. Cho phép Admin tạo mới, phân cấp 4 tầng (Mẫu ngành -> Hạng mục -> Cột dữ liệu -> Công thức) và bật/tắt các nhóm chi phí: Phôi nguyên vật liệu chính, Gia công chế tạo, Xử lý bề mặt/Sơn, Vật tư phụ BOM cấp 2, Nhân công đóng gói, Dịch vụ thầu phụ ngoài.
* **Bố cục:**
  * Cây thư mục Mẫu dự toán theo ngành (Cơ khí kết cấu thép, Nhôm kính định hình, Cắt laser tấm, Bao bì đóng gói).
  * Trình cấu hình thuộc tính cột (Column Schema Builder): Tên hiển thị, Kiểu dữ liệu (Text, Number, Lookup Kho, Formula, Badge), Đơn vị tính (Dual UoM), Giá trị mặc định, Ẩn/hiện theo điều kiện.

---

### Trang 1.10: Động cơ Công thức & Sandbox Kiểm thử (Formula Engine Sandbox) - [P1]
* **URL:** `/settings/formula-engine`
* **Mục đích:** Đồng bộ Module 06 của `SETTING_CUSTOMIZE v2.2`. Cung cấp môi trường Sandbox an toàn (sử dụng thư viện `mathjs` / `expr-eval`) để chuyên viên định mức viết và kiểm thử công thức tính hao hụt, công thức tính diện tích/khối lượng phôi, phí Setup cố định và chiết khấu bậc thang.
* **Bố cục:**
  * Khung soạn thảo công thức có gợi ý cú pháp (Autocomplete syntax, Intellisense danh mục biến hệ thống: `item.length`, `item.width`, `item.density`, `scrap_rate`...).
  * Khung mô phỏng kiểm thử (Sandbox Test Runner): Nhập thông số mẫu thử $\rightarrow$ Bấm "Chạy thử nghiệm" $\rightarrow$ Hiển thị kết quả tức thì và thời gian thực thi (ms).

---

### Trang 1.11: Chính sách Giá bán, Trần Margin & Bảng Đơn giá có Hạn hiệu lực (Pricing Policies & Effective Dates) - [P1]
* **URL:** `/settings/pricing-policies`
* **Mục đích:** Đồng bộ Module 07 & 08 của `SETTING_CUSTOMIZE v2.2`. Quản lý danh mục bảng giá gốc nguyên vật liệu và đơn giá công đoạn gia công với cơ chế Ngày bắt đầu (`effectiveDate`) & Ngày kết thúc (`expirationDate`).
* **Bố cục:**
  * Bảng thiết lập phương thức tính giá mặc định: Markup trên giá vốn COGS hoặc Gross Margin mục tiêu (%).
  * Ma trận phân quyền chiết khấu: Ngưỡng trần chiết khấu Sales được tự quyết (ví dụ $\le 5\%$), ngưỡng cần Trưởng phòng duyệt ($5\% - 15\%$), ngưỡng cần Giám đốc duyệt ($> 15\%$).
  * Quản lý các phiên bản bảng giá: Kích hoạt phiên bản mới mà không làm thay đổi giá của các đơn hàng đã chốt snapshot (`CONFIRMED`).

---

### Trang 1.12: Quản lý Mẫu in Chứng từ & Trường Dữ liệu Tùy biến (Document Templates & Custom Fields) - [P1]
* **URL:** `/settings/custom-fields`
* **Mục đích:** Đồng bộ Module 11 & 12 của `SETTING_CUSTOMIZE v2.2`. Trình thiết kế kéo thả mẫu in PDF (Đơn hàng, Báo giá, Phiếu xuất kho) và khai báo các trường dữ liệu tùy chỉnh cho Khách hàng, Đơn hàng, Sản phẩm.
* **Bố cục:**
  * Tab 1: Trình thiết kế mẫu in chứng từ kéo thả (Drag-and-drop Layout): Logo doanh nghiệp, căn lề, font chữ, ẩn hiện giá vốn nội bộ khi xuất file gửi khách hàng.
  * Tab 2: Danh sách trường tùy biến (Custom Fields): Thêm trường đặc thù (ví dụ: "Số hiệu bản vẽ công trình", "Tiêu chuẩn mạ kẽm ASTM", "Độ ẩm gỗ yêu cầu").

## 5. PHÂN HỆ II: THƯƠNG MẠI & KINH DOANH (CRM, BÁO GIÁ CPQ & ĐƠN HÀNG OMS)

### Trang 2.1: Quản lý Khách hàng & Lịch sử Giao dịch (CRM Hub)
* **URL:** `/crm/customers`
* **Mục đích:** Quản lý tập trung hồ sơ khách hàng doanh nghiệp B2B và khách hàng bán lẻ B2C, hạn mức công nợ và địa chỉ nhận hàng.
* **Bố cục:**
  * Thanh số liệu: Tổng số khách hàng đang giao dịch, Tổng dư nợ hiện tại, Số khách hàng chạm trần công nợ.
  * Bảng danh sách: Mã KH, Tên công ty/Khách hàng, Phân loại (Đại lý cấp 1, Công trình, Bán lẻ), Hạn mức công nợ (Credit Limit), Dư nợ thực tế, Số ngày được nợ, Người phụ trách kinh doanh, Trạng thái.
* **Drawer Chi tiết Khách hàng (`/crm/customers/[id]`):**
  * Tab 1: Thông tin pháp nhân, mã số thuế, đầu mối liên hệ chính.
  * Tab 2: Danh sách địa chỉ nhận hàng (kèm tọa độ GPS để hỗ trợ thuật toán xếp xe giao hàng tự động).
  * Tab 3: Lịch sử đơn hàng, tỷ lệ thanh toán đúng hạn.
  * Tab 4: Chính sách chiết khấu bậc thang và bảng giá riêng theo hợp đồng.

---

### Trang 2.2: Danh sách & Quản lý Báo giá (CPQ & Báo giá tự động)
* **URL:** `/crm/quotes`
* **Mục đích:** Lập báo giá thương mại, tự động tính giá theo định mức phôi thép và công cắt gọt (AI-CPQ).
* **Bố cục:**
  * Bảng báo giá: Số báo giá, Ngày tạo, Tên khách hàng, Tổng giá trị trước thuế, Mức chiết khấu, Biên lợi nhuận dự kiến (Gross Margin %), Trạng thái (DRAFT, SENT, ACCEPTED, REJECTED, EXPIRED), Hạn hiệu lực.
  * Thao tác nhanh: Gửi email PDF báo giá cho khách hàng, Bấm "Chuyển thành Đơn hàng chính thức" (Convert to Order).

---

### Trang 2.3: Tạo Báo giá mới & Trích xuất Hợp đồng PDF (AI Contract OCR)
* **URL:** `/crm/quotes/create`
* **Bố cục:**
  * *Khu vực Upload tài liệu:* Tải lên file PDF Hợp đồng hoặc Báo giá yêu cầu từ khách hàng. AI OCR tự động trích xuất: Danh mục hàng, số lượng, quy cách yêu cầu, các điều khoản phạt trễ tiến độ bất lợi (đánh dấu màu đỏ).
  * *Form báo giá động:* Nhập kích thước (Dài × Rộng × Dày), hệ thống tự động tính khối lượng (Kg) nhân đơn giá thép thị trường + Đơn giá công đoạn (Cắt laser, chấn CNC) ra giá vốn tức thì.

---

### Trang 2.4: Danh sách Đơn hàng Thông minh (Orders Hub)
* **URL:** `/orders`
* **Mục đích:** Trung tâm điều hành toàn bộ đơn hàng trong hệ thống với các bộ lọc phân cấp mạnh mẽ.
* **Bố cục:**
  * **Bộ lọc thông minh (Multi-filter bar):**
    * Ô tìm kiếm đa năng: Tìm theo Mã đơn (#SO-...), Tên khách hàng, Tên sản phẩm, Mã bản vẽ.
    * Lọc theo Trạng thái vòng đời: Tất cả, Chờ duyệt, Đã xác nhận, Thiếu vật tư, Đang sản xuất, Đang giao, Đã giao xong.
    * Lọc theo Kênh: Đơn B2B, B2C, Sàn TMĐT (Shopee, TikTok Shop).
    * Lọc theo Tình trạng kho: Đủ tồn khả dụng (Xanh), Thiếu tồn (Đỏ), Đang khóa giữ (Vàng).
  * **Bảng dữ liệu Đơn hàng:**
    * Cột 1: Mã đơn & Ngày tạo (có icon nhận diện kênh bán).
    * Cột 2: Khách hàng & Người phụ trách (Sales Admin).
    * Cột 3: Số lượng mặt hàng (Line items) & File bản vẽ kỹ thuật đính kèm (nếu có).
    * Cột 4: Tổng giá trị đơn hàng (VNĐ) & Tình trạng thanh toán/công nợ.
    * Cột 5: Ngày giao hàng cam kết (SLA Delivery Date) & Cảnh báo đếm ngược thời gian.
    * Cột 6: Trạng thái tồn kho (Đủ tồn / Thiếu vật tư - sinh PR).
    * Cột 7: Trạng thái đơn hàng (Badge màu ngữ nghĩa).
    * Cột 8: Hành động (Xem chi tiết, Duyệt đơn, In phiếu, Hủy đơn).
  * **Thao tác hàng loạt (Batch Actions):** Chọn nhiều đơn → Gom vào Chuyến xe vận chuyển, Xuất báo cáo Excel, Duyệt nhanh hàng loạt.

---

### Trang 2.5: Tạo Đơn hàng Thủ công & Đọc PO tự động bằng AI (AI PO Reader)
* **URL:** `/orders/create`
* **Mục đích:** Tiếp nhận đơn hàng nhanh chóng, hỗ trợ đọc tự động file PO/Hợp đồng PDF của khách hàng để tạo đơn nháp trong 5 giây.
* **Bố cục chia đôi (Split-view Screen):**
  * **Khung bên trái (Document Viewer & Upload):**
    * Vùng kéo thả file PO (Hỗ trợ PDF, Ảnh scan PNG/JPG).
    * Bộ xem tài liệu PDF tích hợp: Có công cụ zoom, xoay trang, highlight các dòng văn bản AI đã đọc được.
  * **Khung bên phải (Structured Form Data do AI trích xuất):**
    * Phần 1 - Thông tin chung: Tự động điền Tên khách hàng (Khớp với CSDL CRM), Số hiệu PO khách cấp, Ngày yêu cầu giao hàng, Địa chỉ giao hàng.
    * Phần 2 - Danh sách dòng hàng (Order Lines): Bảng các sản phẩm gồm Tên hàng, Mã SKU gợi ý (Fuzzy Match), Số lượng, Đơn vị tính, Đơn giá trong PO.
    * *Cảnh báo AI thông minh:* Nếu đơn giá trong PO của khách thấp hơn bảng giá niêm yết trong hệ thống → Tô đỏ cảnh báo sai lệch giá và hiển thị tỷ lệ % chênh lệch.
  * **Thanh tác vụ dưới cùng:** Nút "Lưu đơn nháp (Draft)", Nút "Chuyển Kỹ thuật bóc tách bản vẽ", Nút "Xác nhận & Khóa kho".

---

### Trang 2.6: Chi tiết Đơn hàng & Theo dõi Tiến độ 360° (Order 360 Tracking Hub)
* **URL:** `/orders/[id]`
* **Mục đích:** Cung cấp góc nhìn toàn diện từ A đến Z của 1 đơn hàng cụ thể, kết nối dữ liệu từ 6 phòng ban.
* **Bố cục dạng Tabs chuyên sâu:**
  * **Thanh đầu trang (Header Summary):** Mã đơn hàng, Tên khách hàng, Giá trị, Nút Action ngữ cảnh (Hủy đơn, Sửa, Phát hành lệnh sản xuất, Tạo chuyến giao).
  * **Dải tiến trình thời gian (Horizontal Stepper):** `Tạo đơn` ➔ `Bóc tách BOM` ➔ `Khóa giữ kho` ➔ `Sản xuất xưởng` ➔ `Xuất kho giao vận` ➔ `Giao hàng hoàn tất`. Bấm vào từng bước để nhảy đến dữ liệu chứng từ tương ứng.
  * **Tab 1 - Dòng hàng & Định mức BOM:** Hiển thị chi tiết từng sản phẩm, bản vẽ CAD tương ứng, bảng định mức vật tư tiêu hao, trạng thái vật tư thực tế (Đã có sẵn tại kho hay Đang chờ mua PR).
  * **Tab 2 - Tồn kho & Điều phối xuất hàng:** Tình trạng khóa giữ kho (`reserved_qty`), vị trí ô kệ nhặt hàng (Bin location), mã phiếu Pick-list.
  * **Tab 3 - Tiến độ Sản xuất (MES Tracking):** Mã Lệnh sản xuất (MO), công đoạn hiện tại (Ví dụ: Đã cắt laser xong, đang chấn định hình), tỷ lệ hoàn thành (%).
  * **Tab 4 - Vận chuyển & Bằng chứng giao hàng (POD):** Mã chuyến xe, Biển số xe & Tên tài xế, Tọa độ GPS hiện tại của xe, Ảnh chụp kiện hàng thực tế khi khách nhận + Chữ ký điện tử.
  * **Tab 5 - Chứng từ & Hóa đơn:** Đính kèm file hợp đồng, phiếu xuất kho, hóa đơn điện tử VAT, chứng chỉ chất lượng CO/CQ đính kèm.
  * **Tab 6 - Lịch sử thay đổi (Audit Trail):** Ghi rõ từng giây ai đã duyệt đơn, ai đã đổi ngày giao hàng, lý do thay đổi.

---

### Trang 2.7: Trung tâm Gộp & Tách Đơn hàng Thông minh (Order Split & Merge Hub) - [P0 - Excel Core]
* **URL:** `/orders/split-merge`
* **Mục đích:** Giải quyết triệt để bài toán nghiệp vụ xuất kho và giao vận linh hoạt: Gộp nhiều đơn nhỏ cùng tuyến để tiết kiệm chi phí; hoặc Tách đơn hàng lớn thành nhiều đợt giao hoặc tách theo kho chứa hàng.
* **Bố cục chia 2 vùng chức năng:**
  * **1. Nghiệp vụ Tách đơn (Order Splitting):**
    * Chọn 1 đơn hàng gốc (#SO-1080) ➔ Hệ thống bung danh sách các dòng sản phẩm.
    * *Phương thức tách:*
      - *Tách theo Tồn kho xuất xứ:* Các mặt hàng có sẵn tại Kho A tách thành đơn con `#SO-1080-A`; các mặt hàng nằm tại Kho B tách thành `#SO-1080-B`.
      - *Tách theo Tiến độ giao hàng:* 50% số lượng giao trước vào ngày mai; 50% số lượng giao đợt 2 sau 7 ngày.
    * Hệ thống tự động sinh các mã đơn con có quan hệ kế thừa với đơn gốc, cập nhật lại kế hoạch thanh toán và phiếu xuất kho tương ứng.
  * **2. Nghiệp vụ Gộp đơn (Order Merging):**
    * Danh sách các đơn hàng lẻ có cùng Khách hàng hoặc cùng Tọa độ địa chỉ giao nhận.
    * Tích chọn 3–5 đơn hàng lẻ ➔ Bấm nút **"Gộp thành Đơn hàng Tổng"** (`#SO-MERGED-...`).
    * Toàn bộ dòng hàng được tổng hợp chung vào 1 lệnh xuất kho duy nhất và 1 chuyến xe giao hàng, giúp giảm thiểu 40% chi phí cầu đường và thủ tục bốc xếp.

---

## 6. PHÂN HỆ III: KỸ THUẬT R&D, BẢN VẼ AI & BOM ĐỘNG (CAD/BOM ENGINE)

### Trang 3.1: Quản lý Thư viện Bản vẽ Kỹ thuật
* **URL:** `/drawings`
* **Mục đích:** Lưu trữ, quản lý phiên bản (v1, v2, v3...) và trạng thái xử lý AI của các tệp bản vẽ CAD/PDF khổ lớn.
* **Bố cục:**
  * Thẻ thống kê: Tổng số bản vẽ, Đã bóc tách thành công, Bản vẽ cần kỹ sư đối soát tay, Bản vẽ lỗi định dạng.
  * Bảng dữ liệu: Thumbnail xem trước bản vẽ, Mã bản vẽ (DWG Number), Tên chi tiết, Phiên bản (Revision), Đơn hàng liên kết, Định dạng tệp (PDF Vector, Scanned TIFF, DWG, PNG), Trạng thái xử lý ngầm (Upload ➔ Đang cắt RoI ➔ Đang chạy Gemini 1.5 ➔ Đã bóc tách BOM ➔ Đã duyệt), Dấu thời gian.
  * Thao tác: Bấm vào dòng để mở trực tiếp màn hình Dual-Screen Review.

---

### Trang 3.2: Upload & Xử lý Bản vẽ Đa trang
* **URL:** `/drawings/upload`
* **Bố cục:** Vùng tải tệp hỗ trợ kéo thả tệp PDF đa trang hoặc ảnh độ phân giải cao (≥ 300 DPI). Hiển thị thanh tiến trình xử lý thời gian thực qua WebSocket, tự động tách trang và phân loại trang Khung tên / trang Bảng kê chi tiết.

---

### Trang 3.3: Màn hình Soi bản vẽ & Đối soát BOM Đôi (Dual-Screen Review) - *MÀN HÌNH ĐẶC TRƯNG*
* **URL:** `/drawings/[id]/review`
* **Mục đích:** Không gian làm việc chuyên nghiệp cho Kỹ sư R&D: Vừa soi bản vẽ kỹ thuật phóng to, vừa đối soát, sửa đổi và chốt bảng kê vật tư BOM do AI bóc tách tự động.
* **Bố cục chia đôi đối xứng (50:50 hoặc 60:40):**
  * **CỬA SỔ BÊN TRÁI: BỘ XEM BẢN VẼ TƯƠNG TÁC (INTERACTIVE CAD VIEWER)**
    * Công nghệ nền tảng: Canvas đồ họa dựa trên `pdfjs-dist` kết hợp lớp phủ SVG Annotation Layer.
    * Thanh công cụ trên đỉnh: Zoom In/Out (hỗ trợ cuộn chuột mượt mà), Pan (kéo rê chuột), Xoay bản vẽ 90 độ, Đặt lại khung hình (Reset View), Đổi lớp hiển thị (Layer Toggle: Ẩn/Hiện Bounding Boxes, Ẩn/Hiện Chú giải kích thước).
    * Hộp bao thông minh (Normalized Bounding Boxes): Hệ thống tự động vẽ các khung viền chữ nhật bao quanh từng chi tiết cơ khí và các dòng thông số trên bản vẽ dựa trên tọa độ chuẩn hóa `0.0 - 1.0`.
    * Bộ chọn trang (Page Selector) & Chuyển đổi phiên bản (Version Comparison: So sánh trực quan điểm khác biệt giữa bản vẽ v1 và v2).
  * **CỬA SỔ BÊN PHẢI: BẢNG ĐỐI SOÁT BOM VÀ KHỚP MÃ VẬT TƯ (BOM GRID)**
    * Thẻ trạng thái trên cùng: Điểm tin cậy trung bình của AI (Overall Confidence Score: e.g. 92.4%), Thời gian AI bóc tách (e.g. 8.2 giây).
    * **Bảng dữ liệu dòng BOM (Data Grid chỉnh sửa trực tiếp):**
      * Cột 1: STT & Mã định danh chi tiết (Part No.).
      * Cột 2: Tên chi tiết cơ khí (Part Name).
      * Cột 3: Số lượng (Quantity).
      * Cột 4: Quy cách kích thước: Dài × Rộng × Dày (mm) hoặc Đường kính / Tiêu chuẩn ren.
      * Cột 5: Mác thép / Vật liệu quy định (e.g. SS400, SUS304, CT3, Nhôm A6061).
      * Cột 6: Mã SKU vật tư khớp trong kho (Fuzzy SKU Match): Dropdown thông minh gợi ý các mã kho gần đúng nhất kèm % tương đồng. Kỹ sư có thể chọn đổi sang mã khác.
      * Cột 7: Khối lượng tính toán tự động (Kg): Hệ thống lấy Kích thước × Tỷ trọng mác thép để quy đổi ra Kg chuẩn.
      * Cột 8: Độ tin cậy (Confidence): Dòng có độ tin cậy < 75% tự động tô viền vàng hoặc đỏ để kỹ sư tập trung kiểm tra.
      * Cột 9: Thao tác: Nút Xóa dòng, Nút Thêm chi tiết mới thủ công.
  * **CƠ CHẾ TƯƠNG TÁC ĐỒNG BỘ HAI CHIỀU (BI-DIRECTIONAL INTERACTION):**
    1. *Từ Bản vẽ sang Bảng BOM:* Kỹ sư nhấp chuột vào một hộp bao (Bounding Box) trên bản vẽ bên trái ➔ Bản ghi chi tiết tương ứng trên Bảng BOM bên phải tự động được cuộn đến và phát sáng viền xanh (Highlight).
    2. *Từ Bảng BOM sang Bản vẽ:* Kỹ sư nhấp vào một dòng trên Bảng BOM bên phải ➔ Khung xem bản vẽ bên trái tự động di chuyển (Pan) và phóng to (Zoom) đúng vào vị trí chi tiết đó trên bản vẽ kỹ thuật.
  * **TÍNH NĂNG TƯƠNG TÁC CHUYÊN SÂU TRÊN BẢN VẼ (ADVANCED INTERACTIVE FEATURES):**
    1. *Popup tra cứu Tồn kho & Nhà cung cấp tức thì (Material Hover Inspection):* Khi kỹ sư nhấp vào một chi tiết cơ khí hoặc mác thép trên bản vẽ ➔ Một popup nổi (Popover) hiển thị tức thì: Số lượng tồn kho khả dụng hiện tại trong WMS (`available_qty`), Vị trí ô kệ chứa phôi, Giá nhập gần nhất và Top 3 Nhà cung cấp đang có hàng sẵn để phục vụ quyết định sản xuất nhanh.
    2. *Hệ thống Ghi chú & Bình luận tương tác (CAD Annotation Threading):* Kỹ sư R&D và nhân viên Sales có thể khoanh vùng trực tiếp lên bản vẽ để để lại lời nhắn (Ví dụ: "Khách yêu cầu vát mép C1 tại 4 lỗ này", "Cần kiểm tra lại dung sai độ dày tấm"). Lời nhắn hiển thị dạng sợi chỉ hội thoại (Threaded Chat) có gắn thẻ @mention đồng nghiệp.
    3. *Trợ lý Hỏi đáp Tài liệu Kỹ thuật (Technical PDF Copilot):* Khung chat AI tích hợp ngay bên dưới bản vẽ, cho phép kỹ sư gõ câu hỏi tự nhiên: "Bản vẽ này có những yêu cầu xử lý nhiệt luyện nào không?", "Tổng chiều dài đường hàn kết cấu là bao nhiêu mét?" ➔ AI đọc bản vẽ và trích xuất câu trả lời trong 3 giây.
  * **HỌC TỪ THAO TÁC NGƯỜI DÙNG (FEEDBACK LOOP):**
    * Khi kỹ sư sửa một tên gọi viết tắt hoặc chọn lại mã SKU khác với AI đề xuất ➔ Hệ thống ghi nhận vào Từ điển bí danh (Alias Dictionary) để lần sau AI tự động gán đúng mã mà không cần sửa lại.
  * **THANH TÁC VỤ PHÊ DUYỆT CUỐI TRANG:**
    * Nút "Lưu bản nháp" (Save Draft).
    * Nút "Xác nhận & Chốt BOM" (Confirm BOM): Chuyển trạng thái đơn hàng sang `CONFIRMED`, khóa dữ liệu bản vẽ, tự động tạo Bản sao bất biến (Snapshot) phục vụ kiểm toán và kích hoạt kiểm tra tồn kho.

---

### Trang 3.4: Quản lý Yêu cầu Thay đổi Kỹ thuật (ECR / ECO on Shopfloor)
* **URL:** `/drawings/engineering-change`
* **Mục đích:** Xử lý các thay đổi thiết kế khẩn cấp khi đơn hàng đã chuyển sang xưởng sản xuất, tự động cảnh báo dừng gia công các chi tiết bị đổi bản vẽ.
* **Bố cục:** Bảng quản lý phiếu thay đổi kỹ thuật (ECO Number), Lý do đổi (Khách yêu cầu, Sửa lỗi dung sai, Đổi mác thép do hết hàng), Danh sách Lệnh sản xuất (MO) bị ảnh hưởng, Nút phê duyệt áp dụng bản vẽ mới vào chuyền.

---

## 7. PHÂN HỆ IV: QUẢN LÝ KHO THÔNG MINH (WMS & DUAL UOM)

### Trang 4.1: Bảng Cân đối Tồn kho & Đơn vị tính kép (Dual UoM Inventory)
* **URL:** `/inventory/stock`
* **Mục đích:** Tra cứu chi tiết số lượng tồn kho theo thời gian thực, tách biệt hoàn toàn giữa Tồn vật lý và Tồn khả dụng theo Đơn vị tính kép.
* **Bố cục:**
  * Khối tóm tắt: Tổng giá trị hàng tồn kho (VNĐ), Tổng khối lượng tồn (Tấn), Tỷ lệ lấp đầy kho (Occupancy Rate %).
  * Bộ lọc: Kho (Kho Tổng, Kho Phân Xưởng, Kho Thành Phẩm), Dãy/Kệ (Aisle/Rack), Mác thép, Trạng thái cảnh báo (Đủ hàng, Sắp hết, Vượt định mức).
  * **Bảng dữ liệu Tồn kho Đơn vị kép:**
    * Mã SKU & Tên quy cách vật tư.
    * Vị trí lưu trữ: Kho - Dãy - Kệ - Ô (Bin Location: e.g. WH1-A02-B03).
    * Số Lô (Lot Number) & Hạn sử dụng / Ngày nhập kho.
    * **Tồn kho vật lý (Physical Qty):** Số lượng thực tế đang nằm trên kệ (Ví dụ: 120 Cây / 3,450 Kg).
    * **Tồn kho khóa giữ (Reserved Qty):** Số lượng đã giữ cho các đơn hàng đã duyệt (Ví dụ: 80 Cây / 2,300 Kg).
    * **Tồn kho khả dụng (Available Qty):** Số lượng còn tự do có thể bán tiếp (Physical - Reserved = 40 Cây / 1,150 Kg).
    * **Tồn đang trên đường về (In-transit Qty):** Hàng đã đặt nhà cung cấp đang chở về.
    * Thao tác: Xem thẻ kho, Khóa giữ thủ công, Điều chuyển vị trí.

---

### Trang 4.2: Quản lý Nhập kho từ Nhà cung cấp (Inbound WMS)
* **URL:** `/inventory/inbound`
* **Mục đích:** Quản lý quy trình tiếp nhận nguyên vật liệu từ đơn mua hàng PO, ghi nhận dung sai cân nặng thực tế và chứng chỉ CO/CQ.
* **Bố cục:**
  * Bảng phiếu nhập kho: Số phiếu nhập (GRN), Mã đơn PO đối chiếu, Tên nhà cung cấp, Ngày giao, Số dòng hàng, Trạng thái (Chờ dỡ hàng, Đang kiểm tra QC, Đã nhập kho).
* **Modal Tạo Phiếu Nhập kho mới:**
  * Chọn đơn PO ➔ Hệ thống tự động bung các mặt hàng cần nhập.
  * Nhập số lượng thực nhận theo Đơn vị tính kép: Số cây/tấm thực nhận và Khối lượng cân thực tế (Kg).
  * Đính kèm chứng chỉ CO/CQ của lô hàng (Hỗ trợ upload ảnh chụp từ điện thoại).

---

### Trang 4.3: Pick-list & Quản lý Xuất kho Giao hàng (Outbound WMS)
* **URL:** `/inventory/outbound`
* **Mục đích:** Tạo danh sách nhặt hàng điện tử (Pick-list) phục vụ đóng gói và bàn giao hàng cho tài xế hoặc xưởng sản xuất.
* **Bố cục:**
  * Danh sách lệnh xuất: Số phiếu xuất, Mã đơn hàng, Điểm đến (Giao cho khách hay Đưa vào chuyền gia công), Thời hạn xuất kho.
* **Màn hình Chi tiết Pick-list:**
  * Thứ tự tuyến đường nhặt hàng tối ưu trong kho: Sắp xếp theo thứ tự dãy ô kệ gần nhất đến xa nhất để công nhân không phải đi lòng vòng.
  * Từng dòng hàng: Mã SKU, Tên hàng, Số lượng cần nhặt, Vị trí ô kệ, Trạng thái (Chưa nhặt, Đã nhặt, Đã đối soát).
  * Nút "Xác nhận xuất kho hoàn tất" ➔ Hệ thống tự động trừ tồn kho vật lý (`physical_qty`) và giải phóng tồn khóa giữ (`reserved_qty`).

---

### Trang 4.4: Điều chuyển Tồn kho Nội bộ & Vị trí Ô kệ (Internal Stock Transfer)
* **URL:** `/inventory/transfers`
* **Mục đích:** Điều chuyển hàng hóa giữa các kho chi nhánh hoặc di dời vị trí giữa các ô kệ trong cùng một kho.
* **Bố cục:** Tạo phiếu điều chuyển (Kho nguồn ➔ Kho đích), danh sách SKU, số lượng chuyển, người thực hiện bốc xếp.

---

### Trang 4.5: Phiếu Kiểm kê Kho Định kỳ (Cycle Counting)
* **URL:** `/inventory/stocktaking`
* **Mục đích:** Quản lý quy trình kiểm kê tồn kho theo chu kỳ hoặc kiểm kê đột xuất từng khu vực mà không cần dừng hoạt động toàn kho.
* **Bố cục:**
  * Lập kế hoạch kiểm kê: Chọn khu vực (Dãy kệ A, B) hoặc theo Nhóm SKU giá trị cao.
  * Bảng đối soát kiểm kê: Số lượng trên hệ thống vs Số lượng đếm thực tế (Tấm/Cây & Kg), Số lượng chênh lệch (Thừa/Thiếu), Giá trị chênh lệch (VNĐ), Lý do chênh lệch.
  * Nút "Phê duyệt điều chỉnh tồn kho" (Yêu cầu tài khoản Quản lý duyệt).

---

### Trang 4.6: Quản lý Phôi Dư & Tận dụng Phế liệu (Off-cuts Optimization)
* **URL:** `/inventory/off-cuts`
* **Mục đích:** Quản lý các mảnh thép dư sau khi cắt phôi từ các đơn hàng trước để ưu tiên tái sử dụng cho các đơn hàng mới, giảm lãng phí NVL.
* **Bố cục:** Bảng quản lý phôi dư (Mã mẩu, Kích thước thực tế Dài × Rộng × Dày, Mác thép, Vị trí ngăn chứa mẩu phôi, Trạng thái: Tự do / Đã gán vào đơn #SO-...).

---

### Trang 4.7: Sơ đồ Mặt bằng Kho 2D/3D (Bin & Rack Slotting Map)
* **URL:** `/inventory/slotting`
* **Mục đích:** Trực quan hóa mặt bằng kho hàng dạng bản đồ ô kệ, theo dõi mật độ lấp đầy và hỗ trợ thuật toán gợi ý vị trí lưu kho tối ưu.
* **Bố cục:** Sơ đồ kho phân màu theo tỷ lệ đầy (Xanh lá: Còn trống nhiều; Vàng: Sắp đầy; Đỏ: Đầy 100%). Bấm vào từng ô kệ để xem danh sách chi tiết các cuộn/tấm thép đang chứa bên trong.

---

### Trang 4.8: Báo cáo & Phân tích Chi phí Lưu kho (Inventory Holding Costs) - [P1]
* **URL:** `/inventory/costs`
* **Mục đích:** Kiểm soát chi phí vốn ứ đọng và chi phí vận hành kho bãi trên từng tấn phôi kim loại.
* **Bố cục:**
  * Thẻ chỉ số tài chính kho: Tổng giá trị hàng tồn đọng > 90 ngày (Dead Stock), Chi phí lãi vay vốn tồn kho tháng này, Đơn giá lưu kho trung bình trên $m^2$ mặt bằng.
  * Bảng phân tích chi phí theo nhóm SKU: Mã hàng, Khối lượng tồn (Tấn), Số ngày lưu kho bình quân, Chi phí hao mòn/bảo quản, Chi phí cơ hội vốn.
  * Cảnh báo thanh lý: Tự động đánh dấu đỏ các cuộn thép/tấm kim loại tồn đọng quá 180 ngày để đề xuất phòng Kinh doanh áp dụng chương trình giảm giá xả hàng.

---

### Trang 4.9: Dự báo Nhu cầu & Tồn kho An toàn AI (AI Demand Forecasting & Dynamic ROP) - [P2]
* **URL:** `/inventory/forecast-ai`
* **Mục đích:** Ứng dụng mô hình chuỗi thời gian (Time-series ML) để dự báo nhu cầu tiêu thụ thép trong 30–90 ngày tới và tự động tính toán Điểm đặt hàng lại (Reorder Point - ROP) linh hoạt.
* **Bố cục:**
  * Biểu đồ xu hướng: So sánh đường thực tế tiêu thụ vs Đường dự báo AI kèm dải tin cậy 95%.
  * Bảng gợi ý đặt hàng lại: SKU, Mức tồn an toàn tối thiểu động (tự điều chỉnh theo tính mùa vụ xây dựng), Điểm ROP đề xuất, Số lượng đặt hàng tối ưu kinh tế (EOQ - Economic Order Quantity).
  * Thao tác: Bấm nút "Chấp thuận đề xuất AI" ➔ Hệ thống tự động sinh Yêu cầu mua hàng nháp (PR) gửi phòng Mua hàng.

## 8. PHÂN HỆ V: SẢN XUẤT XƯỞNG, ROUTING, QA/QC & BẢO TRÌ CMMS (MES & SHOPFLOOR)

### Trang 5.1: Dashboard Giám sát Phân xưởng Thời gian thực (MES Control Panel)
* **URL:** `/manufacturing`
* **Mục đích:** Trung tâm điều hành chỉ huy sản xuất tại xưởng cơ khí chế tạo, theo dõi năng suất và cảnh báo sự cố máy móc.
* **Bố cục:**
  * **Hàng chỉ số OEE nhà máy:** Hiệu suất vận hành chung (OEE %), Tỷ lệ khả dụng máy (Availability %), Hiệu suất máy (Performance %), Tỷ lệ sản phẩm đạt chuẩn chất lượng (Quality Rate %).
  * **Trạng thái từng dây chuyền / Cụm máy:** Grid thẻ hiển thị từng máy (Cắt Laser CNC 01, Laser 02, Máy Chấn 100T, Robot Hàn 01, Buồng Sơn tĩnh điện):
    * Màu Xanh: Đang chạy gia công lệnh #MO-201.
    * Màu Vàng: Đang thiết lập gá khuôn (Setup time).
    * Màu Đỏ: Dừng sự cố (Kèm đồng hồ đếm thời gian dừng máy Downtime).
  * **Sản lượng trong ca:** Biểu đồ so sánh sản lượng mục tiêu vs sản lượng thực tế đạt được theo từng giờ làm việc.

---

### Trang 5.2: Danh sách Lệnh Sản xuất (Work Orders / MO Management)
* **URL:** `/manufacturing/orders`
* **Mục đích:** Quản lý toàn bộ các Lệnh sản xuất (Manufacturing Orders - MO) được sinh ra từ đơn hàng bán hoặc sản xuất lưu kho.
* **Bố cục:**
  * Bảng Lệnh sản xuất: Mã MO (#MO-...), Mã Đơn hàng gốc (#SO-...), Tên thành phẩm / Cụm chi tiết, Số lượng yêu cầu, Ngày bắt đầu kế hoạch, Hạn hoàn thành, Chuyền/Máy gia công chính, Trạng thái (DRAFT, RELEASED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED), Tiến độ hoàn thành (Thanh % tiến độ).
  * Nút "Phát hành lệnh cho xưởng" (Release MO), Nút "In thẻ công đoạn / Lệnh sản xuất giấy" (Kèm mã QR công đoạn).

---

### Trang 5.3: Chi tiết Lệnh Sản xuất & Bảng Kê Vật tư Tiêu hao (MO Detail)
* **URL:** `/manufacturing/orders/[id]`
* **Mục đích:** Xem chi tiết kết cấu định mức BOM áp dụng cho lệnh sản xuất, tỷ lệ phế phẩm và nhật ký công đoạn.
* **Bố cục dạng Tabs:**
  * Tab 1: Thông số kỹ thuật, bản vẽ gia công đính kèm, danh sách thợ máy phụ trách.
  * Tab 2 - Định mức NVL thực tế vs Kế hoạch: Đối chiếu số lượng thép xuất xưởng so với định mức lý thuyết, tính toán tỷ lệ hao hụt phôi.
  * Tab 3 - Lộ trình công đoạn (Routing Steps): Cắt laser (Xong) ➔ Chấn góc (Đang chạy 60%) ➔ Hàn kết cấu (Chờ) ➔ Sơn tĩnh điện (Chờ).
  * Tab 4 - Báo cáo chất lượng QC theo công đoạn (PQC logs).

---

### Trang 5.4: Lịch Điều độ Sản xuất Trực quan (Gantt Machine Dispatcher)
* **URL:** `/manufacturing/dispatcher`
* **Mục đích:** Lập kế hoạch và sắp xếp thứ tự thực hiện các lệnh sản xuất trên từng máy móc dạng biểu đồ Gantt kéo thả.
* **Bố cục:**
  * Trục dọc: Danh sách máy móc theo tổ đội (Tổ Cắt, Tổ Dập/Chấn, Tổ Hàn, Tổ Sơn, Tổ Lắp ráp).
  * Trục ngang: Trục thời gian (Theo ca làm việc, ngày, tuần).
  * Các khối lệnh MO (Blocks): Kéo thả để đổi máy hoặc đổi giờ gia công. Hệ thống tự động cảnh báo xung đột (Conflict warning) nếu máy bị quá tải hoặc trùng khuôn gá chưa kịp tháo lắp.

---

### Trang 5.5: Quản lý Công đoạn & Định mức Kỹ thuật (Routing Master)
* **URL:** `/manufacturing/routing`
* **Mục đích:** Khai báo quy trình công nghệ chuẩn cho từng dòng sản phẩm cơ khí và thời gian chuẩn (Standard Cycle Time).
* **Bố cục:** Thiết kế chuỗi công đoạn dạng sơ đồ luồng (Workflow builder): Khai báo thời gian gá đặt máy (Setup time), Thời gian gia công 1 sản phẩm (Cycle time), Bậc thợ yêu cầu và loại máy phù hợp.

---

### Trang 5.6: Quản lý Chất lượng Toàn diện (QA/QC & FAI Hub)
* **URL:** `/quality`
* **Mục đích:** Quản lý quy trình kiểm tra chất lượng 3 chặng: Đầu vào (IQC), Bán thành phẩm trên chuyền (PQC) và Thành phẩm xuất xưởng (OQC).
* **Bố cục:**
  * Danh sách biên bản kiểm định: Mã biên bản QC, Loại kiểm tra (IQC/PQC/OQC/FAI), Lô hàng / Lệnh MO, Số lượng kiểm tra, Số lỗi phát hiện, Kết luận (Đạt / Không đạt / Chờ tái chế), Chuyên viên QC thực hiện.
* **Trang Con - Hồ sơ Lô & Quản lý CO/CQ (`/quality/co-cq`):**
  * Lưu trữ các chứng chỉ xuất xưởng, mác thép từ nhà cung cấp phôi. Tích hợp OCR trích xuất tự động thành phần hóa học (C, Si, Mn, P, S) và cơ lý tính (Giới hạn chảy, Độ bền kéo) gắn trực tiếp vào số lô sản xuất.

---

### Trang 5.7: Cổng Tra cứu Nguồn gốc Chất lượng Công khai (QR Public Quality Portal)
* **URL:** `/quality/verify/[lot_id]` *(Trang Web mở cho khách hàng / chủ đầu tư quét QR trên tem nhãn)*
* **Mục đích:** Khách hàng hoặc tư vấn giám sát công trình dùng điện thoại quét mã QR dán trên sản phẩm để kiểm tra nguồn gốc minh bạch.
* **Hiển thị:** Mác thép, ngày sản xuất, tiêu chuẩn nghiệm thu, ảnh chụp kết quả kiểm tra FAI, chứng chỉ CO/CQ gốc dạng PDF có chữ ký số doanh nghiệp.

---

### Trang 5.8: Quản lý Bảo trì Thiết bị & Khuôn dập (CMMS & Tooling Lifecycle)
* **URL:** `/maintenance`
* **Mục đích:** Theo dõi tuổi thọ máy móc, lịch bảo dưỡng định kỳ và quản lý chu kỳ dập khuôn (Shot counter).
* **Bố cục:**
  * Bảng hồ sơ máy & khuôn: Tên thiết bị, Mã tài sản, Vị trí xưởng, Số giờ hoạt động lũy kế, **Số nhát dập khuôn tích lũy (Shot counter - tự động cộng dồn từ số lượng MO hoàn thành)**, Tuổi thọ định mức của khuôn, Trạng thái (Tốt, Cần bảo dưỡng, Hỏng).
  * Danh sách Phiếu sự cố dừng máy (Downtime Maintenance Tickets): Ghi nhận thời gian phát sinh sự cố, mô tả hư hỏng, phân công kỹ thuật viên khắc phục, phụ tùng thay thế.

---

### Trang 5.9: Quản lý Sản phẩm Lỗi & Hành động Khắc phục (Defect Management & CAPA Hub) - [P1]
* **URL:** `/quality/defects`
* **Mục đích:** Quản lý tập trung các biên bản không phù hợp (NCR - Non-Conformance Report) phát sinh tại xưởng và theo dõi các hành động khắc phục phòng ngừa (CAPA).
* **Bố cục:**
  * Thống kê lỗi trong tháng: Tỷ lệ phế phẩm xưởng (% Scrap Rate), Phân loại nguyên nhân lỗi (Lỗi máy cắt, Lỗi thợ chấn góc, Lỗi phôi cong vênh, Lỗi bề mặt sơn).
  * Danh sách biên bản NCR: Mã lỗi, Lệnh sản xuất MO liên quan, Vị trí phát sinh lỗi, Ảnh chụp hiện trường lỗi độ phân giải cao, Quyết định xử lý (Tái chế phế liệu / Hàn sửa lại / Hủy bỏ), Người chịu trách nhiệm.
  * Phiếu theo dõi hành động khắc phục CAPA: Quy định hạn chót và bằng chứng khắc phục của Quản đốc xưởng.

---

### Trang 5.10: Báo cáo Chất lượng & Phân tích Nguyên nhân Gốc rễ (Quality Analytics & RCA) - [P1]
* **URL:** `/quality/reports`
* **Mục đích:** Cung cấp bức tranh toàn cảnh về chất lượng gia công cho Ban Giám đốc và Trưởng phòng QA.
* **Bố cục:**
  * Biểu đồ Pareto: Nhận diện 20% nhóm lỗi gây ra 80% phế phẩm tại nhà máy cơ khí.
  * Chỉ số First Pass Yield (FPY %): Tỷ lệ sản phẩm gia công đạt chuẩn ngay từ lần đầu tiên không cần sửa chữa.
  * Báo cáo đánh giá tay nghề thợ máy: Thống kê tỷ lệ lỗi phân bổ theo từng tổ thợ phục vụ bình xét thi đua và đào tạo tay nghề.

## 9. PHÂN HỆ VI: ĐIỀU PHỐI VẬN CHUYỂN, ĐỘI XE & ĐỐI SOÁT (TMS & FLEET)

### Trang 6.1: Quản lý Hồ sơ Đội xe & Phương tiện (Fleet Management)
* **URL:** `/fleet/vehicles`
* **Mục đích:** Quản lý toàn bộ danh sách phương tiện vận tải thuộc sở hữu công ty hoặc xe thuê ngoài (3PL).
* **Bố cục:**
  * Bộ lọc: Phân loại xe (Xe tải 1.5 Tấn, 2.5 Tấn, 5 Tấn, 10 Tấn, Xe Container, Xe ba gác xưởng), Trạng thái (Sẵn sàng, Đang chạy chuyến, Đang bảo dưỡng định kỳ).
  * Bảng dữ liệu phương tiện: Biển số xe, Loại thùng (Thùng bạt, Thùng kín, Thùng lạnh), Thể tích thùng ($m^3$), Tải trọng tối đa chở được (Kg), Hạn đăng kiểm & Bảo hiểm xe (Tô đỏ cảnh báo sắp hết hạn trước 15 ngày), Lái xe phụ trách mặc định.
* **Modal Thêm/Sửa Xe:** Form thông số kỹ thuật xe, hình ảnh đăng kiểm, hạn bảo dưỡng.

---

### Trang 6.2: Quản lý Hồ sơ Tài xế & Phân công Lịch trực (Driver Management)
* **URL:** `/fleet/drivers`
* **Mục đích:** Quản lý danh sách tài xế, bằng lái, trạng thái hoạt động và lịch phân ca chạy xe.
* **Bố cục:**
  * Bảng tài xế: Ảnh đại diện, Họ tên, Số điện thoại, Hạng bằng lái (B2, C, D, FC...), Trạng thái hoạt động (Đang rảnh, Đang đi giao chuyến #TRIP-..., Đang nghỉ phép), Điểm đánh giá chất lượng (Rating sao từ khách hàng), Thiết bị di động sử dụng (Tên máy smartphone, Phiên bản App, Trạng thái kết nối GPS nền).

---

### Trang 6.3: Cấu hình Bảng giá Cước Vận chuyển Linh hoạt (Transport Tariffs)
* **URL:** `/fleet/tariffs`
* **Mục đích:** Thiết lập công thức tính cước vận chuyển tự động để tính chi phí giao hàng cho khách hoặc đối soát cước với đội xe ngoài.
* **Bố cục:** Bảng giá cước đa chiều:
  * Cách tính theo Kilomet (Bậc thang: Giá mở cửa 2km đầu, giá mỗi km tiếp theo).
  * Cách tính theo Khu vực hành chính (Đồng giá theo Quận/Huyện, Tuyến liên tỉnh).
  * Phụ phí tải trọng và phí bốc xếp hai đầu cầu.

---

### Trang 6.4: Trung tâm Gom đơn & Lập Chuyến xe Vận chuyển (Trip Dispatcher Console)
* **URL:** `/trips/create`
* **Mục đích:** Màn hình điều phối trung tâm cho Dispatcher: Gom 5–10 đơn hàng lẻ vào 1 chuyến xe tải để tối ưu tải trọng và tuyến đường.
* **Bố cục chia 2 cột chuyên nghiệp:**
  * **Cột bên trái - Danh sách Đơn hàng chờ giao (Pending Delivery Orders):**
    * Thẻ từng đơn hàng: Mã đơn, Khách hàng, Địa chỉ giao, Khối lượng hàng (Kg), Thể tích ($m^3$), Khung giờ nhận hàng yêu cầu (Time Windows).
    * Hỗ trợ tích chọn nhiều đơn để kéo thả (Drag & Drop) sang chuyến xe.
  * **Cột bên phải - Thiết lập Chuyến xe & Tối ưu Lộ trình:**
    * Chọn Xe tải & Chọn Tài xế phụ trách.
    * Thanh đo tỷ lệ đầy thùng hàng thời gian thực: Tự động tính tổng khối lượng hàng đã gom so với tải trọng xe (e.g. Đã chứa 2,150 kg / 2,500 kg - Đạt 86% tải ➔ Màu Xanh Emerald an toàn; nếu vượt 100% ➔ Tô đỏ báo quá tải).
    * Bản đồ xem trước lộ trình (Route Preview): Hệ thống tự động sắp xếp thứ tự các điểm dừng từ điểm 1 đến điểm cuối sao cho đường đi ngắn nhất, tránh đường cấm tải theo giờ.
  * Nút CTA: "Phát hành Chuyến xe & Bắn thông báo xuống Mobile Tài xế".

---

### Trang 6.5: Danh sách & Quản lý Chuyến xe Vận chuyển (Trips Hub)
* **URL:** `/trips`
* **Mục đích:** Theo dõi tổng quan tiến độ của tất cả các chuyến xe vận chuyển đang lăn bánh trong ngày.
* **Bố cục:**
  * Bảng chuyến xe: Mã chuyến (#TRIP-...), Biển số xe & Tên tài xế, Số lượng điểm dừng (Ví dụ: 8 điểm giao), Tổng khối lượng/thể tích chở, Giờ xuất bãi thực tế, Giờ dự kiến hoàn thành (ETA), Tiến độ giao (Ví dụ: Đã giao 5/8 điểm), Trạng thái chuyến (MỚI TẠO ➔ ĐANG LÊN HÀNG ➔ ĐANG CHẠY ➔ HOÀN THÀNH ➔ ĐỐI SOÁT XONG), Cột thao tác nhanh.

---

### Trang 6.6: Bản đồ Số Giám sát GPS Xe Thời gian thực (Live GPS Mapbox Radar)
* **URL:** `/trips/map-tracking`
* **Mục đích:** Giám sát trực quan vị trí tất cả các xe tải trên bản đồ số thời gian thực bằng chính tín hiệu GPS từ điện thoại tài xế (chu kỳ 30 giây/lần).
* **Bố cục:**
  * Bản đồ Mapbox GL JS chiếm toàn màn hình với Dark Map Style công nghệ cao.
  * Marker động: Hiển thị biểu tượng xe tải di chuyển kèm Biển số và Vận tốc tức thời.
  * Màu sắc Marker:
    * Xanh lá: Xe đang chạy bình thường đúng lộ trình.
    * Vàng: Xe đang dừng đỗ bốc dỡ hàng tại điểm giao.
    * Đỏ nhấp nháy: Xe đang bị kẹt hoặc có nguy cơ giao trễ hạn SLA của khách hàng > 30 phút.
  * Thanh bên (Slide-over Panel): Bấm vào một xe trên bản đồ để bung bảng chi tiết: Danh sách các đơn hàng trên xe, Lịch sử vết di chuyển (Breadcrumbs trail), Nút gọi điện nhanh cho tài xế.

---

### Trang 6.7: Bằng chứng Giao hàng Điện tử (Electronic POD Repository)
* **URL:** `/trips/pod`
* **Mục đích:** Tra cứu và lưu trữ bằng chứng giao hàng hợp pháp thay thế hoàn toàn cho phiếu giao hàng giấy truyền thống.
* **Bố cục:**
  * Bảng bản ghi POD: Mã đơn hàng, Tên khách hàng, Tên người ký nhận thực tế, Dấu thời gian giao hàng chính xác, Tọa độ GPS nơi giao (kèm link đối chiếu với địa chỉ đăng ký), Mã xác thực OTP (với đơn hàng giá trị cao).
  * Thư viện ảnh POD: Xem trực tiếp ảnh chụp kiện hàng nguyên vẹn tại kho khách hàng và hình ảnh chữ ký cảm ứng của người nhận.

---

### Trang 6.8: Đối soát Cước Vận chuyển, Chi phí Phát sinh & Tiền thu hộ COD
* **URL:** `/trips/reconciliation`
* **Mục đích:** Quyết toán tài chính sau khi chuyến xe hoàn thành: Đối chiếu tiền cước dự kiến vs thực tế, kiểm soát tiền mặt COD tài xế thu nộp về quỹ.
* **Bố cục:**
  * Bảng quyết toán chuyến: Mã chuyến, Tài xế, Tiền cước tạm tính theo hợp đồng, Phí cầu đường/bến bãi phát sinh thực tế (có ảnh chụp vé trạm BOT do tài xế tải lên), Tổng tiền mặt COD đã thu từ khách hàng, Trạng thái bàn giao tiền mặt cho thủ quỹ (Chưa nộp / Đã nộp đủ vào két), Nút "Khóa quyết toán chuyến xe".

---

## 10. PHÂN HỆ VII: MUA HÀNG & QUẢN LÝ NHÀ CUNG CẤP (PROCUREMENT & SRM)

### Trang 7.1: Bảng Đề xuất Mua hàng Tự động (AI-MRP & Purchase Requests)
* **URL:** `/procurement/requests`
* **Mục đích:** Quản lý các Yêu cầu Mua hàng (Purchase Requests - PR) được tự động sinh ra khi hệ thống phát hiện đơn hàng bị thiếu vật tư (`SHORTAGE`).
* **Bố cục:**
  * Danh sách PR: Mã PR, Tên vật tư/Mác thép cần mua, Quy cách kích thước, Số lượng thiếu hụt, Đơn hàng kích hoạt, Mức độ khẩn cấp (P0 - Khẩn cấp vào chuyền, P1 - Định kỳ).
  * **Bộ gom đơn AI (AI Demand Aggregator):** Thuật toán tự động quét nhu cầu vật tư của toàn bộ các đơn hàng trong 30 ngày tới, gom các yêu cầu mua lẻ thép cùng mác thành 1 đơn lớn để đạt số lượng đặt hàng tối thiểu (MOQ) của nhà máy luyện thép nhằm hưởng chiết khấu tốt nhất.
  * Thao tác: Bấm 1 nút "Sinh đơn đặt hàng mua (PO) gửi nhà cung cấp".

---

### Trang 7.2: Danh sách & Quản lý Đơn Đặt hàng Mua (Purchase Orders - PO Hub)
* **URL:** `/procurement/orders`
* **Mục đích:** Quản lý quy trình phát hành, phê duyệt ngân sách và theo dõi tiến độ giao hàng từ các nhà cung cấp NVL.
* **Bố cục:** Bảng đơn PO: Số PO, Nhà cung cấp, Tổng giá trị đơn mua, Ngày giao hàng cam kết, Tình trạng hàng về kho (Chưa giao, Đã giao một phần, Đã nhập kho đủ 100%), Trạng thái phê duyệt (Chờ Giám đốc duyệt ➔ Đã gửi NCC ➔ Hoàn tất).

---

### Trang 7.3: Hồ sơ Nhà Cung cấp & Chấm điểm KPI (SRM Scorecard)
* **URL:** `/srm/suppliers`
* **Mục đích:** Quản lý hồ sơ pháp lý, năng lực cung ứng và xếp hạng tín nhiệm các đối tác cung cấp nguyên vật liệu cơ khí.
* **Bố cục:**
  * Thẻ chấm điểm nhà cung cấp (Supplier Scorecard): Tỷ lệ giao hàng đúng hẹn (OTD %), Tỷ lệ hàng lỗi chất lượng phải trả về (% QC Rejection), Mức độ cạnh tranh về giá, Xếp hạng sao tín nhiệm (1 sao đến 5 sao).
  * Bảng đối tác cung ứng: Tên công ty, Nhóm vật tư chủ lực (Thép cuộn, Thép tấm, Bulong ốc vít, Khí hàn, Sơn), Hạn mức công nợ được cấp, Thời hạn thanh toán (Net 30, Net 60).

---

### Trang 7.4: Cổng Đấu thầu Chào giá Điện tử (e-RFQ Portal)
* **URL:** `/srm/rfq`
* **Mục đích:** Phòng Mua hàng tạo gói thầu mua nguyên vật liệu khối lượng lớn, hệ thống tự động gửi yêu cầu chào giá đến danh sách nhà cung cấp đã chọn.
* **Bố cục:** Bảng ma trận so sánh báo giá tự động (Bid Comparison Matrix): Đặt các nhà cung cấp cạnh nhau theo 3 cột (Đơn giá, Thời gian giao hàng, Điều khoản thanh toán) ➔ AI tự động tô sáng đề xuất phương án tối ưu nhất về chi phí và tiến độ.

---

### Trang 7.5: Quản lý Hợp đồng Nhà Cung cấp & Lịch sử Nhập hàng (Supplier Contracts & Inbound History) - [P1]
* **URL:** `/procurement/contracts`
* **Mục đích:** Quản lý hợp đồng nguyên tắc khung, cam kết sản lượng năm và theo dõi lịch sử cung ứng của từng đơn vị bán phôi kim loại.
* **Bố cục:**
  * Bảng Hợp đồng khung: Số hợp đồng, Nhà cung cấp, Thời hạn hiệu lực, Hạn mức công nợ được cấp, Cam kết chiết khấu theo sản lượng tích lũy (Rebate Tier).
  * Tab Lịch sử Nhập hàng: Truy vết toàn bộ các lần giao hàng của nhà cung cấp trong 12 tháng qua, thời gian trễ giao hàng bình quân, khối lượng phôi đã nhập.

---

### Trang 7.6: AI Đối soát Hóa đơn Nhà Cung cấp 3 Bên (3-Way Invoice Matching OCR) - [P2]
* **URL:** `/procurement/ocr-matching`
* **Mục đích:** Tự động hóa đối chiếu 3 chiều giữa **Đơn mua hàng PO** $\leftrightarrow$ **Phiếu thực nhận kho GRN** $\leftrightarrow$ **Hóa đơn điện tử VAT của NCC**.
* **Bố cục & Cơ chế AI:**
  * Tải lên file PDF Hóa đơn điện tử XML/PDF từ nhà cung cấp.
  * AI OCR tự động trích xuất bảng kê mặt hàng, đơn giá, tiền thuế và tiến hành đối soát 3 chiều:
    * Kiểm tra số lượng: Khối lượng trên hóa đơn có khớp với số cân thực tế thủ kho đã nhập tại phiếu GRN không?
    * Kiểm tra đơn giá: Đơn giá trên hóa đơn có đúng với đơn giá đã chốt trên PO không?
  * Đánh dấu màu: Xanh lá nếu khớp 100%; Đỏ nếu lệch số lượng hoặc đơn giá tăng bất thường $\rightarrow$ Chặn thanh toán và gửi cảnh báo sang phòng Kế toán.

## 11. PHÂN HỆ VIII: CỔNG TỰ PHỤC VỤ ĐỐI TÁC (PORTALS & RMA)

### Trang 8.1: Portal Khách hàng Tự phục vụ (Customer Self-Service Portal)
* **URL:** `/portal/customer` *(Không gian riêng có xác thực dành cho đối tác mua hàng B2B)*
* **Mục đích:** Cung cấp trải nghiệm minh bạch, cho phép khách hàng tự tra cứu đơn, tải hóa đơn, duyệt báo giá mà không cần gọi điện hỏi nhân viên kinh doanh.
* **Bố cục:**
  * Trang chủ khách hàng: Danh sách các đơn hàng đang đặt, Dư nợ công nợ hiện tại.
  * Màn hình Theo dõi Đơn hàng Thời gian thực (Live Order Tracker): Khách hàng thấy vị trí xe giao hàng đang chạy đến công trình của mình kèm giờ ETA chính xác.
  * Kho chứng từ số: Khách hàng tự tải file Hợp đồng, Biên bản giao hàng có chữ ký POD, Chứng chỉ chất lượng CO/CQ và Hóa đơn điện tử VAT.

---

### Trang 8.2: Portal Nhà Cung cấp Tự phục vụ (Vendor Self-Service Portal)
* **URL:** `/portal/vendor` *(Dành riêng cho các đơn vị bán nguyên vật liệu)*
* **Mục đích:** Nhà cung cấp chủ động tiếp nhận đơn mua, in tem nhãn chuẩn và tải lên chứng chỉ chất lượng trước khi xuất hàng đến kho SAGO.
* **Bố cục:**
  * Danh sách đơn PO SAGO gửi sang: Nhà cung cấp bấm "Xác nhận nhận đơn" hoặc "Đề xuất đổi ngày giao".
  * Mô-đun In Tem nhãn Barcode/QR tiêu chuẩn: Tự động in tem định danh kiện hàng theo chuẩn của hệ thống WMS SAGO để khi chở đến kho chỉ cần quét mã là xong.
  * Tải lên chứng chỉ CO/CQ và Hóa đơn xuất xưởng điện tử trước khi cho xe lăn bánh.

---

### Trang 8.3: Cổng Đổi trả & Khiếu nại Logistics Ngược (RMA Portal)
* **URL:** `/portal/rma`
* **Mục đích:** Tiếp nhận khiếu nại sản phẩm lỗi, quản lý luồng hàng trả về xưởng và tự động sinh chứng từ giảm trừ công nợ.
* **Bố cục:**
  * Màn hình tạo yêu cầu RMA: Khách hàng chọn mã đơn gốc, chọn sản phẩm bị lỗi, nhập số lượng, tải ảnh chụp vị trí lỗi/cong vênh.
  * **Bảng điều khiển phân luồng xử lý hàng trả về (Return Dispositioning):**
    * Khi kiện hàng trả về đến kho, bộ phận QC kiểm định và bấm chọn phân luồng:
      1. *Tái chế / Phế phẩm:* Chuyển về kho phôi vụn để bán thanh lý.
      2. *Sửa chữa / Gia công lại:* Sinh Lệnh sản xuất sửa chữa (Rework MO) đẩy lại xưởng.
      3. *Đạt chuẩn / Đóng gói lại:* Nhập lại kho hàng bán bình thường.
  * **Tự động cấp Credit Memo:** Khi kết quả QC hàng trả được phê duyệt ➔ Hệ thống tự động sinh Chứng từ giảm trừ công nợ (Credit Memo) khấu trừ thẳng vào công nợ đơn sau của khách hàng.

---

## 12. PHÂN HỆ IX: ĐẶC TẢ CHI TIẾT ỨNG DỤNG DI ĐỘNG TÀI XẾ (FLUTTER MOBILE APP)

Ứng dụng di động dành riêng cho tài xế xe tải/container giao hàng ngoài đường, xây dựng trên nền tảng **Flutter**, thiết kế theo triết lý **Offline-First**, hoạt động ổn định ngay cả khi đi vào vùng hầm tối hoặc mất sóng 4G.

```
       LUỒNG 8 MÀN HÌNH CHÍNH CỦA APP MOBILE TÀI XẾ
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Màn hình 1  │ ──> │  Màn hình 2  │ ──> │  Màn hình 3  │ ──> │  Màn hình 4  │
│  Đăng nhập & │     │  Trang chủ ca│     │  Chi tiết lộ │     │  Chi tiết    │
│  Bật GPS nền │     │  làm việc    │     │  trình chuyến│     │  Điểm giao   │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
                                                                      │
                                                ┌─────────────────────┴─────────────────────┐
                                                ▼                                           ▼
                                         ┌──────────────┐                            ┌──────────────┐
                                         │  Màn hình 5  │                            │  Màn hình 6  │
                                         │  Xác nhận POD│                            │  Báo cáo Giao│
                                         │  (Ảnh/Ký/OTP)│                            │  thất bại    │
                                         └──────────────┘                            └──────────────┘
                                                │                                           │
                                                └─────────────────────┬─────────────────────┘
                                                                      ▼
                                                               ┌──────────────┐     ┌──────────────┐
                                                               │  Màn hình 7  │ ──> │  Màn hình 8  │
                                                               │  Ví COD & Bàn│     │  Lịch sử ca  │
                                                               │  giao két quỹ│     │  & Đồng bộ   │
                                                               └──────────────┘     └──────────────┘
```

### Màn hình DRV-01: Đăng nhập Tài xế & Kiểm tra Quyền Truy cập Thiết bị
* **Giao diện:** Logo SAGO, Form nhập Số điện thoại tài xế + Mật khẩu (hoặc Đăng nhập nhanh bằng mã OTP SMS / Quét vân tay Biometric).
* **Cơ chế nền tảng quan trọng:**
  * Khi đăng nhập thành công, app hiển thị thông báo bắt buộc cấp quyền: **"Cho phép truy cập vị trí mọi lúc (Allow Always Location)"**.
  * Dịch vụ định vị chạy ngầm (Background Geolocation Service) được khởi động, ghi nhận tọa độ GPS và gửi gói tin nhẹ (Payload < 1KB gồm Lat, Lng, Speed, Bearing) về máy chủ mỗi 30 giây một lần bằng sóng 4G của điện thoại.
  * Tối ưu thuật toán tiết kiệm pin: Khi phát hiện xe đứng yên không di chuyển quá 5 phút, app tự động giảm tần suất quét GPS để tiết kiệm pin cho tài xế.

---

### Màn hình DRV-02: Trang chủ Ca làm việc & Danh sách Chuyến xe hôm nay
* **Giao diện:**
  * Phần đầu trang: Lời chào tài xế, Biển số xe được gán hôm nay, Nút chuyển trạng thái nhanh (Sẵn sàng nhận chuyến / Nghỉ giữa ca).
  * Thẻ tóm tắt ngày: Tổng số đơn cần giao, Khối lượng hàng trên xe, Tổng tiền COD cần thu.
  * Danh sách Chuyến xe: Thẻ hiển thị mã chuyến (#TRIP-102), Số điểm dừng (Ví dụ: 7 điểm giao), Giờ xuất bãi, Nút to bản màu xanh "BẮT ĐẦU CHUYẾN XE".

---

### Màn hình DRV-03: Chi tiết Lộ trình Chuyến xe & Thứ tự Điểm dừng
* **Giao diện:**
  * Bản đồ tích hợp: Hiển thị lộ trình xe chạy và đánh số thứ tự các điểm dừng (1, 2, 3... 7).
  * Danh sách cuộn dạng thẻ các điểm dừng theo thứ tự ưu tiên giao:
    * Thẻ điểm dừng: Số thứ tự, Tên người nhận, Địa chỉ rút gọn, Khung giờ hẹn giao, Số kiện hàng, Trạng thái (Đang đến ➔ Đang giao ➔ Hoàn thành).
    * Nút hành động nhanh: Nút "Chỉ đường" (Bấm vào tự động mở Google Maps hoặc Apple Maps để dẫn đường tối ưu tránh kẹt xe), Nút "Gọi khách" (Mở trình gọi điện thoại trực tiếp).

---

### Màn hình DRV-04: Chi tiết Điểm giao hàng & Danh sách Kiện hàng
* **Giao diện:**
  * Khi tài xế đến gần điểm giao trong bán kính 100m (Geofencing), app tự động rung chuông báo hiệu.
  * Thông tin chi tiết: Tên khách hàng, Số điện thoại người nhận, Ghi chú giao hàng (Ví dụ: "Hàng cồng kềnh, cần xe nâng hỗ trợ hạ hàng tại cổng số 2").
  * Danh sách kiện hàng bàn giao: Tên chi tiết, Kích thước, Số lượng, Khối lượng phôi (Kg).
  * Nút "KHÁCH NHẬN ĐỦ HÀNG - TIẾN HÀNH POD" (Màu xanh lá) & Nút "BÁO SỰ CỐ KHÔNG GIAO ĐƯỢC" (Màu đỏ).

---

### Màn hình DRV-05: Thực hiện Bằng chứng Giao hàng Điện tử (Mobile POD)
* **Giao diện:** Bước chốt hạ quan trọng nhất để xóa bỏ biên bản giấy:
  1. *Chụp ảnh hiện trường:* Nút bấm mở Camera điện thoại ➔ Tài xế chụp tối thiểu 1 ảnh rõ nét kiện hàng đã dỡ xuống an toàn tại kho của khách (Ảnh tự động gắn Watermark ngầm: Tọa độ GPS + Ngày giờ chính xác).
  2. *Ký nhận điện tử cảm ứng:* Vùng khung vẽ màu trắng chiếm 1/3 màn hình để người nhận hàng dùng ngón tay ký tên trực tiếp lên màn hình điện thoại + Nhập họ tên người ký.
  3. *Xác thực mã OTP (Đơn giá trị cao):* Nếu đơn hàng trị giá > 50 triệu VNĐ, hệ thống tự động bắn mã SMS OTP 6 số vào điện thoại khách hàng; tài xế yêu cầu khách cung cấp mã để nhập vào form xác thực.
  4. *Xác nhận thu tiền COD:* Ô hiển thị số tiền mặt cần thu (Ví dụ: 12,500,000 đ); tài xế tick xác nhận "Đã nhận đủ tiền mặt".
  * Nút to bản "HOÀN TẤT ĐIỂM GIAO" ➔ Đơn hàng lập tức chuyển trạng thái `DELIVERED` trên máy tính Web Control Tower của điều phối viên.

---

### Màn hình DRV-06: Báo cáo Giao hàng Thất bại (Delivery Issue Ticket)
* **Giao diện:** Khi khách không nhận hàng hoặc không liên lạc được:
  * Chọn lý do giao thất bại: Khách không nghe máy (đã gọi 3 cuộc), Khách đổi lịch giao, Sai địa chỉ công trình, Khách từ chối nhận do hàng trầy xước/sai quy cách.
  * Bắt buộc chụp 1 ảnh minh chứng (Ví dụ: Ảnh chụp màn hình nhật ký cuộc gọi hoặc ảnh cửa kho khách đóng kín).
  * Hẹn giờ giao lại: Chọn ca sáng mai hoặc chuyển hàng hoàn trả về kho xuất.

---

### DRV-07: Ví Tiền Mặt COD & Bảng Kê Quyết toán Cuối Ngày
* **Giao diện:**
  * Hiển thị tổng số tiền mặt COD tài xế đang giữ trong người sau cả ngày giao hàng.
  * Danh sách từng khoản tiền mặt thu từ các đơn hàng.
  * Nút "Yêu cầu nộp tiền về két thủ quỹ": Hiển thị mã QR để thủ quỹ quét xác nhận nhận đủ tiền mặt khi xe quay về bãi.

---

### DRV-08: Lịch sử Chuyến xe & Trung tâm Đồng bộ Dữ liệu Ngoại tuyến (Offline Sync Hub)
* **Giao diện:**
  * Tra cứu lại các chuyến xe đã hoàn thành trong tháng, xem lại các ảnh POD đã chụp.
  * **Trạng thái kết nối mạng & Hàng đợi ngoại tuyến (Offline Queue):**
    * Khi tài xế giao hàng ở vùng mất sóng viễn thông, app lưu toàn bộ ảnh chụp POD và chữ ký vào cơ sở dữ liệu cục bộ SQLite/Isar DB trên điện thoại.
    * Khi điện thoại bắt lại được sóng 4G/WiFi, app tự động kích hoạt tiến trình ngầm (Background Sync) đẩy toàn bộ dữ liệu tồn đọng lên máy chủ MinIO/S3 mà tài xế không cần bấm nút thủ công nào.

---

## 13. PHÂN HỆ X: ĐẶC TẢ CHI TIẾT MÀN HÌNH HIỆN TRƯỜNG (TABLET XƯỞNG & PDA KHO)

### 13.1. HỆ THỐNG MÀN HÌNH TABLET XƯỞNG SẢN XUẤT (PAPERLESS TERMINAL)
Thiết kế chạy trên máy tính bảng 10-12 inch gắn cố định tại từng cụm máy gia công cơ khí (Laser, Chấn, Hàn, Sơn, Lắp), loại bỏ hoàn toàn việc in bản vẽ giấy A3 mang vào xưởng.

```
       LUỒNG MÀN HÌNH TABLET PHÂN XƯỞNG SẢN XUẤT
┌─────────────────────────┐        ┌─────────────────────────┐
│  Màn hình TBL-01        │ ─────> │  Màn hình TBL-02        │
│  Chọn Chuyền / Cụm Máy  │        │  Hàng đợi Công việc     │
└─────────────────────────┘        └─────────────────────────┘
                                                │
                                                ▼
┌─────────────────────────┐        ┌─────────────────────────┐
│  Màn hình TBL-04        │ <───── │  Màn hình TBL-03        │
│  Báo Dừng Máy Sự Cố     │        │  Thao tác Gia công      │
│  (Downtime Ticket)      │        │  & Xem Bản vẽ CAD khổ lớn│
└─────────────────────────┘        └─────────────────────────┘
```

#### Màn hình TBL-01: Đăng nhập Ca thợ & Chọn Cụm máy làm việc
* **Bố cục:** Thợ quẹt thẻ nhân viên qua camera (Quét mã QR trên thẻ thợ) hoặc chọn tên trong danh sách tổ sản xuất. Chọn cụm máy mình phụ trách ca hôm nay (Ví dụ: Máy Cắt Laser Fiber 12kW - Máy số 02).

#### Màn hình TBL-02: Hàng đợi Công việc tại Máy (Job Queue at Machine)
* **Bố cục:** Danh sách các Lệnh sản xuất (MO) đang xếp hàng chờ gia công tại máy này. Sắp xếp theo mức độ ưu tiên: Đơn gấp giao trong ngày ➔ Đơn tiêu chuẩn. Hiển thị rõ: Tên sản phẩm, Mã mác thép yêu cầu, Số lượng phôi cần cắt, Thời gian gia công dự kiến.

#### Màn hình TBL-03: Màn hình Thực thi Gia công & Xem Bản vẽ Khổ lớn *(MÀN HÌNH CỐT LÕI)*
* **Bố cục:**
  * **Cửa sổ hiển thị bản vẽ:** Chiếm 65% màn hình bên trái, hiển thị trực tiếp bản vẽ kỹ thuật chi tiết của sản phẩm. Thợ có thể dùng 2 ngón tay chạm cảm ứng để phóng to/thu nhỏ soi các dung sai và đường chấn góc.
  * **Bảng điều khiển tác vụ bên phải:**
    * Thông tin phôi: Yêu cầu lấy tấm thép quy cách bao nhiêu từ giá phôi.
    * Bộ đếm thời gian thực hiện (Live Timer): Bấm nút to màu xanh lá **"BẮT ĐẦU GIA CÔNG"** ➔ Đồng hồ đếm giờ ca làm việc.
    * Form báo cáo cuối mẻ: Thợ gõ số lượng sản phẩm hoàn thành đạt chuẩn (Good Qty) và số lượng phế phẩm lỗi nếu có (Scrap Qty).
    * Nút bấm lớn màu xanh dương **"HOÀN THÀNH CÔNG ĐOẠN"** ➔ Tự động cập nhật sản lượng lên Control Tower và đẩy lệnh sang công đoạn tiếp theo.

#### Màn hình TBL-04: Báo Dừng Máy Sự Cố Khẩn Cấp (Machine Downtime Alert)
* **Bố cục:** Nút bấm màu đỏ cực lớn trên màn hình: **"BÁO DỪNG MÁY"**.
* Khi thợ bấm vào: Pop-up yêu cầu chọn nhanh 1 trong 4 lý do (1. Hỏng đầu cắt/bạc đạn; 2. Hết khí nitơ/khí oxy; 3. Chờ phôi nguyên vật liệu; 4. Lỗi phần mềm CNC).
* Hệ thống tự động kích hoạt đồng hồ đếm thời gian dừng máy và bắn thông báo khẩn cấp lên ứng dụng của Trưởng phòng Bảo trì CMMS và Quản đốc xưởng.

---

### 13.2. HỆ THỐNG MÀN HÌNH PDA QUÉT MÃ KHO (SMARTPHONE/PDA SCANNER)
Tận dụng chính Camera sau của điện thoại thông minh hoặc máy quét PDA chuyên dụng, giúp thủ kho thao tác di động 100% trong kho mà không cần máy tính bàn.

#### Màn hình PDA-01: Quét Nhận Hàng Nhập kho Inbound (PO Inbound Scanning)
* **Thao tác:** Hướng camera vào mã Barcode/QR trên kiện thép nhà cung cấp giao đến.
* **Xử lý:** Màn hình hiển thị ngay thông tin mặt hàng, đối chiếu tự động với đơn PO. Nếu quét đúng hàng ➔ Phát tiếng "Beep" vui tai màu xanh; nếu quét nhầm mã hàng không có trong PO ➔ Rung mạnh và phát âm thanh cảnh báo lỗi màu đỏ "Buzzer".

#### Màn hình PDA-02: Quét Nhặt hàng Xuất kho theo Lộ trình (Picking Flow)
* **Thao tác:** Màn hình chỉ dẫn thủ kho đi đến vị trí kệ cụ thể (Ví dụ: "Đi đến Kệ A-03, Ngăn 2").
* Thủ kho quét mã QR dán trên ô kệ để xác nhận đã đứng đúng vị trí ➔ Quét mã kiện hàng cần lấy ➔ Gõ số lượng nhặt ➔ App tự động chuyển hướng dẫn sang vị trí ô kệ tiếp theo.

#### Màn hình PDA-03: Quét Kiểm soát Kiện hàng tại Cửa xuất xe (Staging Loading Check)
* **Thao tác:** Trước khi bốc hàng lên thùng xe tải, nhân viên bốc xếp quét mã từng kiện hàng tại cửa xuất (Dock).
* Hệ thống kiểm tra xem kiện hàng này có đúng thuộc Chuyến xe #TRIP đang đỗ ở cửa Dock đó hay không. Ngăn chặn 100% việc xếp nhầm đơn hàng của khách này sang xe của khách khác.

#### Màn hình PDA-04: Quét Kiểm kê Tồn kho Ô kệ (Bin Cycle Counting)
* **Thao tác:** Quét mã ô kệ ➔ Quét tất cả các cuộn/tấm thép đang nằm trong ô ➔ Hệ thống tự động tính tổng số lượng đếm được và so khớp với số liệu tồn kho trên sổ sách.

---

## 14. PHÂN HỆ XI: CÔNG NGHỆ NÂNG CAO, IOT, ESG & TÀI CHÍNH SCF (GIAI ĐOẠN 4 & 5)

### Trang 11.1: Trợ lý Ảo Điều hành Thông minh (Autonomous Operations Copilot)
* **URL:** `/copilot`
* **Mục đích:** Khung chat trực tuyến tích hợp AI Agent (LangChain/LangGraph) cho phép Ban Giám đốc và Trưởng phòng hỏi đáp dữ liệu vận hành bằng tiếng Việt tự nhiên.
* **Kịch bản tương tác mẫu:**
  * *Người dùng gõ:* "Hôm nay có những đơn hàng nào bị thiếu thép tấm SS400 5mm không?"
  * *Copilot trả lời:* "Có 3 đơn hàng đang bị thiếu 1,450 kg thép tấm SS400 5mm: #SO-1082, #SO-1089, #SO-1102. Tổng nhu cầu vượt quá tồn khả dụng. Tôi đề xuất gom chung thành 1 đơn mua hàng PR gửi nhà cung cấp Thép Hòa Phát để lấy giá sỉ. Bạn có muốn tạo PR ngay không?"

---

### Trang 11.2: Báo cáo Phát thải Chuỗi cung ứng Xanh & ESG (ISO 14064 / GLEC)
* **URL:** `/analytics/esg`
* **Mục đích:** Tự động tính toán lượng phát thải khí nhà kính ($CO_2e$) trong toàn bộ quá trình vận chuyển dựa trên chuẩn quốc tế GLEC Framework và ISO 14064.
* **Nguyên tắc kỹ thuật cốt lõi (100% phần mềm thuần túy, không cảm biến):**
  * Thuật toán lấy trực tiếp tổng số Kilomet thực tế xe đã chạy được ghi nhận từ chip GPS điện thoại tài xế.
  * Nhân với Định mức tiêu hao nhiên liệu theo tải trọng xe (Ví dụ: Xe 2.5T tiêu thụ 11 lít dầu/100km) và Hệ số phát thải của nhiên liệu Diesel tiêu chuẩn quốc tế ($2.68 kg CO_2 / lít dầu$).
  * Xuất báo cáo chứng nhận phát thải xanh phục vụ kiểm toán xuất khẩu sang thị trường Châu Âu (CBAM) và các tập đoàn FDI lớn.

---

### Trang 11.3: Cổng Tài chính Chuỗi Cung ứng (Supply Chain Finance - SCF Hub)
* **URL:** `/finance/scf`
* **Mục đích:** Kết nối dữ liệu vận hành với hệ thống ngân hàng và tổ chức tài chính để giải phóng dòng tiền cho doanh nghiệp và nhà cung cấp.
* **Bố cục gồm 3 màn hình nghiệp vụ:**
  1. *Chiết khấu thanh toán sớm (Dynamic Discounting):* Cho phép người mua đề xuất thanh toán tiền hàng cho NCC trước hạn 30 ngày để đổi lấy mức chiết khấu 1.5 - 2%.
  2. *Bao thanh toán PO (Invoice Factoring):* Nhà cung cấp sau khi giao hàng thành công có biên bản POD điện tử có thể bấm 1 nút để yêu cầu ngân hàng giải ngân ứng trước 80% giá trị hóa đơn trong vòng 24 giờ.
  3. *Chấm điểm rủi ro tín dụng đại lý (AI Credit Scoring):* Mô hình Machine Learning tự động phân tích lịch sử trả nợ đúng hạn và sản lượng đặt hàng của các đại lý để đề xuất cấp hạn mức nợ tự động.

---

### Trang 11.4: Trung tâm Giám sát Cảm biến IoT Chuỗi lạnh & Rung chấn Máy CNC (Giai đoạn 5)
* **URL:** `/iot/telemetry`
* **Mục đích:** Thu thập dữ liệu từ các cảm biến công nghiệp chuyên dụng được triển khai ở Giai đoạn 5.
* **Bố cục:**
  * Biểu đồ chuỗi thời gian nhiệt độ & độ ẩm buồng lạnh kho và thùng xe đông lạnh (Lưu trữ trên TimescaleDB, tần suất 10s/lần, cảnh báo lệch quá $\pm 1^\circ C$).
  * Biểu đồ phổ tần số rung động biến đổi Fourier (FFT) của trục chính máy phay/tiện CNC để dự đoán trước hiện tượng mòn bạc đạn hỏng hóc trước 7–14 ngày (Bảo trì dự đoán PdM).

---

### Trang 11.5: Màn hình Soi ngoại quan Băng chuyền Vision AI & Cổng RFID (Giai đoạn 5)
* **URL:** `/iot/vision-qc`
* **Mục đích:** Hiển thị luồng video tốc độ cao từ camera công nghiệp đặt trên băng chuyền kiểm tra sản phẩm xuất xưởng, tự động đóng khung phát hiện vết xước, bavia cơ khí bằng mô hình Computer Vision và quét pallet tự động qua cổng RFID cố định.

---

## 15. PHÂN HỆ XII: BÁO CÁO, PHÂN TÍCH BI & THÔNG BÁO TẬP TRUNG (REPORTS & NOTIFICATIONS HUB)

### Trang 12.1: Trung tâm Thông báo & Cảnh báo Sự kiện Khẩn cấp (Notification Hub) - [P0]
* **URL:** `/notifications`
* **Mục đích:** Trạm tiếp nhận tập trung toàn bộ các thông báo, cảnh báo vận hành và yêu cầu phê duyệt từ tất cả các phân hệ chuỗi cung ứng.
* **Bố cục:**
  * Khay lọc: Tất cả, Chưa đọc, Cảnh báo khẩn cấp (P0), Yêu cầu duyệt, Thông báo kho vận, Thông báo sản xuất.
  * Danh sách thông báo: Biểu tượng ngữ nghĩa trạng thái (Đỏ, Vàng, Xanh), Tiêu đề tóm tắt, Dấu thời gian (ví dụ: "5 phút trước"), Nút hành động nhanh trực tiếp trên thông báo (Ví dụ: "Duyệt nhanh đơn hàng #SO-1092", "Xem bản đồ xe #51C-9821 bị kẹt phà").
  * Tích hợp Drawer thông báo đẩy trên thanh Header góc phải của toàn bộ hệ thống Web.

---

### Trang 12.2: Báo cáo Hiệu suất Chuỗi Cung ứng & KPI Logistics (Logistics & Supply Chain BI) - [P1]
* **URL:** `/reports/logistics`
* **Mục đích:** Cung cấp bộ chỉ số đo lường hiệu quả vận hành logistics và kho vận chuẩn quốc tế cho Ban Giám đốc và Trưởng phòng Điều phối.
* **Bố cục gồm 4 nhóm chỉ số vàng (Executive Dashboard Cards):**
  1. **Order Lead Time (Thời gian hoàn thành đơn hàng):** Thời gian trung bình từ lúc khách đặt đơn đến lúc hàng được giao tại công trình (Cam kết $\le 48$ giờ).
  2. **Order Fill Rate (Tỷ lệ lấp đầy đơn hàng %):** Tỷ lệ các dòng sản phẩm được giao đủ 100% số lượng ngay trong đợt giao đầu tiên.
  3. **On-Time In-Full (OTIF %):** Chỉ số vàng đo lường tỷ lệ đơn hàng vừa đúng hẹn vừa đủ số lượng không bị khiếu nại (Mục tiêu $\ge 96\%$).
  4. **Chi phí Vận chuyển trên Đơn vị (Unit Freight Cost):** Chi phí cước xe bình quân trên 1 tấn hàng và trên mỗi Tấn-Kilomet ($VNĐ / Tấn.Km$).
* **Biểu đồ phân tích chuyên sâu:** Biểu đồ nhiệt (Heatmap) mật độ giao hàng theo các tỉnh thành và biểu đồ so sánh chi phí đội xe nội bộ vs xe thuê ngoài 3PL.

---

### Trang 12.3: Báo cáo Tổng hợp Vận hành & Doanh thu Đơn hàng (Executive Operations BI) - [P1]
* **URL:** `/reports/operations`
* **Mục đích:** Phân tích tổng thể doanh thu, biên lợi nhuận gộp và tiến độ xử lý đơn hàng toàn công ty.
* **Bố cục:**
  * Phân tích doanh thu và biên lợi nhuận (Gross Margin %) theo từng nhóm ngành sản phẩm (Nhôm định hình, Thép tấm kết cấu, Phụ kiện phụ trợ).
  * Báo cáo hiệu suất nhân viên kinh doanh (Sales Performance): Doanh số đạt được, Tỷ lệ chốt báo giá thành công (Quote-to-Order Conversion Rate).
  * Bộ lọc thời gian linh hoạt (Theo Ngày/Tuần/Tháng/Quý/Năm) và xuất báo cáo PDF/Excel phục vụ họp ban lãnh đạo.

---

## 16. LỘ TRÌNH THIẾT KẾ FIGMA & PHÂN KỲ TRIỂN KHAI MVP CHỐT DỨT ĐIỂM

### 16.1. Khuyến nghị Quyết định Chiến lược của Ban Quản trị:
Để giải quyết dứt điểm mâu thuẫn giữa cách tiếp cận của Tài liệu Kiến trúc (Make-to-Order & Bản vẽ AI) và Sheet "Cốt lõi" của File Excel (Điều phối xe & Mobile POD), Ban Quản trị Dự án **chốt triển khai theo Chiến lược MVP Phân kỳ 2 Pha Gối Đầu (Two-Phase Rolling MVP Strategy)**:

* **Pha 1 (Sprint 1–4 / 8 tuần) - "MVP Vận hành Kho vận, Đội xe & OMS Cốt lõi (Quick-Win 14 tính năng Excel)"**:
  * *Mục tiêu:* Đưa ngay hệ thống vào thực tế để quản lý Đơn hàng, Tồn kho, Điều phối xe tải và Giám sát giao hàng có POD điện tử bằng GPS. Tạo dòng tiền và chuyển đổi số tức thì khâu giao vận ngoài đường.
  * *Quy mô:* **Đúng 22 màn hình** (14 màn hình Web Control Tower + 8 màn hình Mobile App Tài xế Flutter).

* **Pha 2 (Sprint 5–8 / 8 tuần tiếp theo) - "MVP Sản xuất Make-to-Order, Bóc tách CAD AI & CPQ Động"**:
  * *Mục tiêu:* Tích hợp phân hệ Kỹ thuật chuyên sâu: Báo giá CPQ tính giá động (`SETTING_CUSTOMIZE`), Màn hình Dual-Screen soi bản vẽ R&D, Bóc tách BOM tự động, Lập lịch Gantt xưởng và Màn hình Tablet cho thợ máy.
  * *Quy mô:* **Bổ sung thêm 16 màn hình** (14 màn hình Web chuyên sâu + 2 màn hình Tablet hiện trường).

* **Pha 3 (Sprint 9–12) - "Mở rộng Chuyên sâu, Cổng Đối tác & Tích hợp Toàn diện"**:
  * Triển khai Cổng Portal Đối tác, Quản lý lỗi CAPA, Cổng tích hợp 3PL/TMĐT/ERP và Báo cáo BI.

---

### 16.2. Danh mục Chi tiết Từng Màn hình Cần Thiết kế Figma trong Pha 1 (22 Màn hình Chuẩn xác):

#### Khối Web Desktop Control Tower (14 Màn hình Web):
1. `SCR-01` (`/auth/login`): Đăng nhập, xác thực 2FA & SSO.
2. `SCR-02` (`/dashboard`): Dashboard Control Tower tinh gọn (Chỉ số đơn, cảnh báo xe trễ SLA, xe đang chạy).
3. `SCR-03` (`/notifications`): Trung tâm thông báo & Cảnh báo khẩn cấp đa kênh.
4. `SCR-04` (`/crm/customers`): Quản lý hồ sơ khách hàng & địa chỉ nhận hàng GPS.
5. `SCR-05` (`/orders`): Danh sách & Quản lý đơn hàng (OMS Hub).
6. `SCR-06` (`/orders/create`): Tạo đơn hàng & Đọc file PO tự động bằng AI.
7. `SCR-07` (`/orders/[id]`): Theo dõi trạng thái đơn hàng & Tiến trình giao hàng 360°.
8. `SCR-08` (`/orders/split-merge`): Gộp và tách đơn hàng linh hoạt theo kho/tuyến.
9. `SCR-09` (`/inventory/stock`): Cân đối tồn kho theo SKU, Lô và Đơn vị tính kép.
10. `SCR-10` (`/inventory/outbound`): Tạo Pick-list nhặt hàng và xuất kho giao vận.
11. `SCR-11` (`/fleet/vehicles` & `/fleet/drivers`): Quản lý hồ sơ đội xe và tài xế.
12. `SCR-12` (`/trips/create`): Trung tâm gom đơn và lập chuyến xe tải.
13. `SCR-13` (`/trips` & `/trips/map-tracking`): Danh sách chuyến xe và Radar bản đồ GPS Mapbox thời gian thực.
14. `SCR-14` (`/trips/pod` & `/trips/reconciliation`): Tra cứu bằng chứng giao hàng POD điện tử và Quyết toán cước/COD.
15. `SCR-15` (`/settings/users` & `/settings/items`): Cấu hình Master Data và Phân quyền RBAC.

#### Khối Mobile App Tài xế Flutter Native (8 Màn hình Mobile):
16. `DRV-01`: Đăng nhập tài xế & Cấp quyền chạy dịch vụ định vị GPS ngầm.
17. `DRV-02`: Trang chủ ca làm việc & Danh sách các chuyến xe hôm nay.
18. `DRV-03`: Chi tiết lộ trình chuyến xe và thứ tự các điểm dừng tối ưu.
19. `DRV-04`: Chi tiết điểm giao hàng và danh sách kiện hàng cần bàn giao.
20. `DRV-05`: **Xác nhận giao hàng POD Điện tử (Chụp ảnh hiện trường + Ký tên cảm ứng + OTP).**
21. `DRV-06`: Báo cáo sự cố giao hàng thất bại kèm ảnh minh chứng.
22. `DRV-07`: Ví tiền mặt thu hộ COD & Bảng kê nộp tiền két quỹ.
23. `DRV-08`: Lịch sử chuyến xe và Trung tâm đồng bộ dữ liệu ngoại tuyến (Offline-First Sync).

---

### 16.3. Danh mục Màn hình Triển khai trong Pha 2 (16 Màn hình Kỹ thuật & Sản xuất MTO):
1. `SCR-16` (`/crm/quotes`): Quản lý Báo giá thương mại.
2. `SCR-17` (`/crm/quotes/create`): **Form Báo giá CPQ Tính giá Động chuyên sâu (Theo đặc tả Setting Customize v2.2).**
3. `SCR-18` (`/drawings`): Thư viện quản lý bản vẽ CAD/PDF khổ lớn.
4. `SCR-19` (`/drawings/upload`): Tải lên và phân tách bản vẽ đa trang bằng AI.
5. `SCR-20` (`/drawings/[id]/review`): **Dual-Screen Review (Soi bản vẽ CAD Zoom/Pan + Bảng đối soát BOM).**
6. `SCR-21` (`/drawings/engineering-change`): Quản lý yêu cầu thay đổi kỹ thuật ECR/ECO.
7. `SCR-22` (`/inventory/inbound`): Nhập kho nguyên vật liệu từ nhà cung cấp theo đơn vị kép.
8. `SCR-23` (`/manufacturing`): Dashboard xưởng sản xuất và giám sát OEE máy móc.
9. `SCR-24` (`/manufacturing/orders`): Danh sách Lệnh sản xuất (Work Orders / MO).
10. `SCR-25` (`/manufacturing/orders/[id]`): Chi tiết Lệnh sản xuất và Bảng định mức tiêu hao.
11. `SCR-26` (`/manufacturing/dispatcher`): Lịch điều độ sản xuất trực quan Gantt kéo thả.
12. `SCR-27` (`/manufacturing/routing`): Khai báo quy trình công nghệ và thời gian chuẩn.
13. `SCR-28` (`/quality`): Quản lý kiểm định chất lượng 3 chặng IQC/PQC/OQC.
14. `SCR-29` (`/procurement/requests`): Bảng làm việc Yêu cầu Mua hàng tự động PR (AI-MRP).
15. `TBL-01` & `TBL-02` (`/shopfloor/terminal`): Màn hình Tablet xưởng nhận việc theo ca và hàng đợi tại máy.
16. `TBL-03` & `TBL-04`: Màn hình Tablet thợ thực thi gia công, soi bản vẽ khổ lớn và Báo dừng máy sự cố.

---

## 17. KẾT LUẬN & HƯỚNG DẪN THỰC THI CHO ĐỘI NGŨ

Bản đặc tả chi tiết toàn diện trên đã:
1. **Lấp đầy 100% các màn hình còn thiếu** của bản phân tích cũ (bổ sung toàn bộ Phân hệ Khách hàng CRM, Báo giá CPQ, Nhập kho Inbound, Kiểm kê, Sơ đồ kho Slotting, Chi tiết MO, Cổng Portal Khách hàng & Nhà cung cấp, Cổng QR Public chất lượng).
2. **Chuẩn hóa chi tiết từng thành phần:** Từ URL route, bố cục chia cột/tab, danh sách cột hiển thị, trường nhập liệu, nút action, modal đến các trạng thái giao diện và phản hồi lỗi.
3. **Phân rã hoàn chỉnh 2 luồng hiện trường đặc thù:** Chuỗi 8 màn hình Mobile App Tài xế (Flutter) và Chuỗi màn hình Paperless Tablet Xưởng + PDA Quét mã Kho.
4. **Đồng bộ triệt để dữ liệu:** Cung cấp ma trận phân quyền RBAC và làm rõ sự khác biệt giữa 2 phương án MVP để đội ngũ UI/UX Designer và Frontend Developer có thể bắt tay vào dựng khung giao diện trên Figma và mã nguồn Next.js / Flutter ngay mà không còn bất kỳ điểm mù nào về nghiệp vụ.
