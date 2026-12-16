# BẢN ĐẶC TẢ KIẾN TRÚC TOÀN DIỆN, CÔNG NGHỆ, PHONG CÁCH THIẾT KẾ & LỘ TRÌNH PHÁT TRIỂN
## NỀN TẢNG SỐ HOÁ CHUỖI CUNG ỨNG & ĐIỀU PHỐI VẬN HÀNH DOANH NGHIỆP TÍCH HỢP AI
*(Enterprise Intelligent Supply Chain & Operations Platform - SAGO Ecosystem)*
*Phiên bản: 2.2 (Bản chuẩn hóa kiến trúc toàn diện: Đồng bộ Bộ mã Enum Trạng thái, Ma trận 8 vai trò RBAC, Lộ trình MVP 2 Pha Gối Đầu & CSDL Hybrid CPQ với Sitemap v2.2 & Setting Customize v2.2) · Ngày ban hành: 19/10/2026*

---

## MỤC LỤC
1. [TỔNG QUAN HỆ THỐNG & ĐỐI TƯỢNG PHỤC VỤ](#1-tổng-quan-hệ-thống--đối-tượng-phục-vụ)
2. [MA TRẬN CHỨC NĂNG CHI TIẾT THEO 18 PHÂN HỆ](#2-ma-trận-chức-năng-chi-tiết-theo-18-phân-hệ)
3. [THIẾT KẾ KIẾN TRÚC TOÀN HỆ THỐNG (SYSTEM ARCHITECTURE)](#3-thiết-kế-kiến-trúc-toàn-hệ-thống-system-architecture)
4. [STACK CÔNG NGHỆ CHI TIẾT (TECHNOLOGY STACK)](#4-stack-công-nghệ-chi-tiết-technology-stack)
5. [PHONG CÁCH THIẾT KẾ & HỆ THỐNG GIAO DIỆN (DESIGN SYSTEM & UI/UX STYLE)](#5-phong-cách-thiết-kế--hệ-thống-giao-diện-design-system--uiux-style)
6. [LỘ TRÌNH TRIỂN KHAI TOÀN BỘ DỰ ÁN 5 GIAI ĐOẠN (ROADMAP 18 THÁNG)](#6-lộ-trình-triển-khai-toàn-bộ-dự-án-5-giai-đoạn-roadmap-18-tháng)
7. [MA TRẬN NGUỒN LỰC, CHI PHÍ VẬN HÀNH & QUẢN TRỊ RỦI RO](#7-ma-trận-nguồn-lực-chi-phí-vận-hành--quản-trị-rủi-ro)
8. [CẤU TRÚC THƯ MỤC DỰ ÁN TOÀN DIỆN (PROJECT DIRECTORY STRUCTURE)](#8-cấu-trúc-thư-mục-dự-án-toàn-diện-project-directory-structure)
9. [HƯỚNG DẪN KHỞI CHẠY DỰ ÁN TỪNG BƯỚC (LOCAL DEVELOPMENT QUICKSTART)](#9-hướng-dẫn-khởi-chạy-dự-án-từng-bước-local-development-quickstart)

---

## 1. TỔNG QUAN HỆ THỐNG & ĐỐI TƯỢNG PHỤC VỤ

Căn cứ từ file phân tích đối tượng và nghiệp vụ (`Đối tượng` & `Chức năng`), nền tảng được định vị là **Hệ điều hành chuỗi cung ứng thông minh (Intelligent Supply Chain OS)** kết nối xuyên suốt từ khâu Kỹ thuật → Mua hàng → Sản xuất → Kho vận → Giao vận ngoài đường → Khách hàng.

### 1.1. Các nhóm đối tượng sử dụng chính:
1. **Doanh nghiệp Sản xuất (Make-to-Order, Gia công OEM/ODM, Sản xuất hàng loạt):**
   * *Người dùng:* Giám đốc Nhà máy, Trưởng phòng Kỹ thuật (R&D), Trưởng phòng PPC, Quản đốc xưởng, Kỹ sư bóc tách bản vẽ.
   * *Nhu cầu cốt lõi:* Bóc tách tự động bản vẽ → Định mức BOM → Lập lịch sản xuất → Khóa giữ vật tư → Giám sát máy OEE.
2. **Nhà phân phối / Bán buôn / Chuỗi bán lẻ (Distributor / B2B Wholesaler):**
   * *Người dùng:* Sales Admin, Quản lý kho tổng, Nhân viên điều phối vận chuyển (Dispatcher).
   * *Nhu cầu cốt lõi:* Tiếp nhận đơn qua PO/Hợp đồng, quản lý tồn kho đa kho (Multi-warehouse), gom đơn xuất xe, quản lý hạn dùng/số lô.
3. **Đội ngũ Vận hành Hậu cần (Logistics & Đội xe):**
   * *Người dùng:* Điều phối viên đội xe, Tài xế xe tải/container, Thủ kho xuất/nhập, Nhân viên giao nhận.
   * *Nhu cầu cốt lõi:* Tối ưu lộ trình giao hàng, App di động nhận chuyến, Định vị GPS thời gian thực, Bằng chứng giao hàng điện tử (POD).
4. **Đối tác Chuỗi cung ứng (Ecosystem Partners):**
   * *Người dùng:* Nhà cung cấp nguyên vật liệu (Vendor Portal), Đơn vị 3PL (GHN, Viettel Post, nhà xe ngoài), Tổ chức tài chính tài trợ vốn (SCF).

---

## 2. MA TRẬN CHỨC NĂNG CHI TIẾT THEO 18 PHÂN HỆ

Toàn bộ 116+ tính năng được chuẩn hóa từ file Excel thành 18 phân hệ nghiệp vụ hoàn chỉnh:

```mermaid
graph TD
    subgraph Core_Business [I. THƯƠNG MẠI & KỸ THUẬT]
        M1[1. Quản lý Khách hàng & Báo giá CPQ]
        M2[2. R&D & Bản vẽ Kỹ thuật AI]
        M3[3. Quản lý Đơn hàng Thông minh]
    end

    subgraph Manufacturing [II. SẢN XUẤT & BẢO TRÌ]
        M4[4. Quản lý Sản xuất & Lệnh MO]
        M5[5. Quản lý Kỹ thuật & Routing]
        M6[6. Quản lý Bảo trì Máy móc CMMS]
        M7[7. Quản lý Chất lượng QA/QC]
    end

    subgraph Supply_Chain [III. KHO VẬN & MUA HÀNG]
        M8[8. Quản lý Nhà cung cấp & Đấu thầu]
        M9[9. Mua hàng & Tự động sinh PR/PO]
        M10[10. Quản lý Kho thông minh WMS]
        M11[11. Ứng dụng PDA Cầm tay Quét mã]
    end

    subgraph Logistics_Delivery [IV. ĐIỀU PHỐI & GIAO VẬN]
        M12[12. Quản lý Vận chuyển & Tuyến xe TMS]
        M13[13. Ứng dụng Tài xế & Mobile POD]
        M14[14. Logistics Ngược & Đổi trả RMA]
    end

    subgraph Advanced_Tech [V. CÔNG NGHỆ NÂNG CAO & TÀI CHÍNH]
        M15[15. Giám sát IoT, Chuỗi lạnh & RTI]
        M16[16. Chuỗi cung ứng Xanh & ESG]
        M17[17. Tài chính Chuỗi cung ứng SCF]
        M18[18. Control Tower & AI Orchestration]
    end

    Core_Business --> Manufacturing
    Manufacturing --> Supply_Chain
    Supply_Chain --> Logistics_Delivery
    Logistics_Delivery --> Advanced_Tech
```

### Bảng đặc tả 18 phân hệ và các tính năng chi tiết:

| STT | Phân hệ | Các tính năng chi tiết theo file Excel | Mức ưu tiên | Công nghệ AI / Tự động hóa |
|:---:|---|---|:---:|---|
| **1** | **Khách hàng & Báo giá (CRM/CPQ)** | - Quản lý hồ sơ B2B, lịch sử đặt hàng<br>- Chính sách giá & chiết khấu bậc thang theo kênh<br>- Báo giá tự động theo thông số kỹ thuật (AI-CPQ)<br>- Trích xuất hợp đồng/báo giá từ PDF (OCR Contract AI) | P1 | AI trích xuất điều khoản bất lợi từ file PDF hợp đồng; AI-CPQ tính giá tức thì theo kích thước/vật liệu. |
| **2** | **Kỹ thuật & Bản vẽ (R&D / CAD)** | - Quản lý bản vẽ CAD/PDF phiên bản (v1, v2...)<br>- Bản vẽ tương tác: Chạm Hotspot hiển thị vật tư<br>- AI tự tạo điểm chạm (Auto-annotation)<br>- BOM tham số động (Parametric BOM Engine)<br>- Quản lý thay đổi kỹ thuật (ECR / ECO trên chuyền) | **P0 (Lõi)** | Multimodal Vision LLM + OpenCV RoI Cropping bóc tách Khung tên & Bảng kê chi tiết. |
| **3** | **Quản lý Đơn hàng (OMS)** | - Đọc PO của khách tự sinh đơn nháp<br>- Tạo/Sửa/Hủy/Duyệt đơn đa kênh (B2B, B2C, Sàn TMĐT)<br>- Gộp nhiều đơn nhỏ / Tách đơn lớn theo chuyến<br>- Theo dõi trạng thái tiến độ đơn hàng 360° | **P0 (Lõi)** | AI Document Parser đọc PO PDF/ảnh tiếng Việt, cảnh báo sai lệch đơn giá so với bảng giá chuẩn. |
| **4** | **Quản lý Sản xuất (MES)** | - Sinh Lệnh sản xuất (Work Order/MO) gắn với BOM<br>- Phân công ca thợ và chuyền sản xuất<br>- Màn hình Web/Tablet tại xưởng (Paperless Terminal) cho thợ bấm bắt đầu/hoàn thành<br>- Theo dõi sản lượng, tỷ lệ phế phẩm, tính toán OEE xưởng<br>*(GĐ 1-4: Thuần phần mềm Web/Tablet, không cảm biến; Cảm biến rung/nhiệt máy CNC chuyển sang GĐ 5)* | P1 | AI Scheduling sắp xếp thứ tự lệnh sản xuất giảm thời gian thay khuôn/chuyển đổi máy. |
| **5** | **Quản lý Công đoạn (Routing)** | - Khai báo lộ trình công nghệ (Cắt → Chấn → Hàn → Sơn → Lắp)<br>- Quản lý định mức nhân công theo công đoạn<br>- Cảnh báo xung đột khuôn gá / máy móc | P1 | Gợi ý tuyến công nghệ tối ưu dựa trên dữ liệu đơn hàng tương tự trong quá khứ. |
| **6** | **Bảo trì Thiết bị (CMMS)** | - Hồ sơ máy móc, khuôn dập, đồ gá (Tooling Lifecycle)<br>- Lập lịch bảo trì định kỳ theo giờ máy chạy & số nhát dập khuôn (Shot counter tính tự động từ Lệnh MO hoặc nhập tay)<br>- Ghi nhận sự cố dừng máy (Downtime tracking)<br>- Phân công kỹ thuật viên sửa chữa<br>*(GĐ 1-4: Thuần phần mềm; Cảm biến tiệm cận đếm chu kỳ dập thực tế & cảm biến rung/nhiệt chuyển sang GĐ 5)* | P2 | Thuật toán dự đoán bảo trì định kỳ dựa trên số lượng sản phẩm hoàn thành từ các lệnh MO. |
| **7** | **Quản lý Chất lượng (QA/QC)** | - Tiêu chuẩn kỹ thuật FAI (First Article Inspection)<br>- Bảng nhật ký chất lượng điện tử (IQC, PQC, OQC) trên Tablet<br>- Nhập số cân NVL thủ công; Chụp ảnh lỗi sản phẩm bằng camera tablet<br>- Đọc & số hóa chứng chỉ CO/CQ gắn vào lô<br>- Cổng tra cứu nguồn gốc chất lượng bằng QR Public<br>*(GĐ 1-4: Thuần phần mềm/Tablet; Camera công nghiệp băng chuyền & kết nối cân sàn RS-232 chuyển sang GĐ 5)* | P1 | OCR đọc CO/CQ tự động; Mobile Camera hỗ trợ thợ QC chụp ảnh lưu vết khuyết tật sản phẩm. |
| **8** | **Quản lý Nhà cung cấp (SRM)** | - Quản lý hồ sơ, chứng chỉ ISO, năng lực NCC<br>- Chấm điểm & xếp hạng NCC (KPI giá, chất lượng, OTD)<br>- Đấu thầu mua hàng (e-RFQ), tự lập bảng so sánh giá | P2 | AI Supplier Scoring tự động cập nhật điểm tín nhiệm và cảnh báo rủi ro đứt gãy nguồn cung. |
| **9** | **Quản lý Mua hàng (Procurement)** | - Tự động tính toán nhu cầu NVL (AI-MRP)<br>- Tự sinh Yêu cầu mua hàng (PR) khi kho thiếu<br>- Tạo và duyệt Đơn đặt hàng mua (PO)<br>- Theo dõi tiến độ giao hàng và thời gian lead time | P1 | AI MRP gom đơn mua chung giữa các đơn hàng để đạt số lượng đặt hàng tối thiểu (MOQ) giá rẻ nhất. |
| **10** | **Quản lý Kho thông minh (WMS)** | - Tồn kho theo SKU / Lô / Hạn dùng / Bin Location<br>- Kiến trúc Đơn vị tính kép (Dual UoM: Cây/Tấm vs Kg)<br>- Khóa giữ tồn kho tự động (Stock Reservation)<br>- Tối ưu vị trí xếp hàng (Slotting Optimization AI)<br>- Điều phối Cross-Docking & Quản lý phôi dư (Off-cuts) | **P0 (Lõi)** | Giải thuật AI phân bổ vị trí lưu kho tối ưu quãng đường di chuyển; AI gợi ý tận dụng mẩu phôi dư. |
| **11** | **Ứng dụng PDA Cầm tay** | - Nhập kho Inbound quét mã Barcode/QR bằng camera điện thoại/máy tính bảng<br>- Nhặt hàng Outbound theo Pick-list điện tử<br>- Kiểm kê kho định kỳ (Cycle count / Full count)<br>*(GĐ 1-4: Tận dụng camera smartphone/tablet, không cần súng quét laser hay đầu đọc chuyên dụng)* | P1 | Quét mã hàng loạt qua Camera điện thoại/PDA; cảnh báo nhặt nhầm vị trí/mã hàng. |
| **12** | **Điều phối Vận chuyển (TMS)** | - Lập kế hoạch giao hàng & gom chuyến tự động<br>- Phân công xe/tài xế theo tải trọng & cung đường<br>- Tối ưu tuyến đường giao hàng (VRP Heuristic)<br>- **Theo dõi định vị GPS xe thời gian thực bằng chính điện thoại tài xế (qua App Mobile, không cần mua thiết bị GPS)**<br>- Tính toán cước phí vận chuyển tự động | **P0 (Lõi)** | Thuật toán AI Vehicle Routing Problem (VRP) kết hợp bản đồ giao thông realtime để giảm 20% chi phí xăng xe. |
| **13** | **Ứng dụng Tài xế & Mobile POD** | - Xem danh sách đơn giao trên Mobile App (Flutter)<br>- Cập nhật trạng thái (Nhận hàng → Đang giao → Đã giao)<br>- **Sử dụng GPS điện thoại tài xế chạy nền gửi tọa độ về máy chủ**<br>- Bằng chứng giao hàng điện tử (POD): Chụp ảnh qua camera điện thoại, Ký nhận cảm ứng, Xác thực OTP | **P0 (Lõi)** | AI POD Verification: Tự động phân tích ảnh chụp giao hàng (đúng hàng, đúng địa điểm, chữ ký hợp lệ). |
| **14** | **Logistics Ngược & Đổi trả (RMA)** | - Cổng tiếp nhận khiếu nại & yêu cầu đổi/trả hàng<br>- Phân luồng xử lý: Phế phẩm, Tái chế, Nhập lại kho<br>- Tự động cấp Credit Memo giảm trừ công nợ | P2 | AI Sentiment Analysis phân loại mức độ nghiêm trọng của khiếu nại để ưu tiên xử lý khẩn cấp. |
| **15** | **Giám sát IoT, Chuỗi lạnh & RTI** | - Theo dõi tài sản quay vòng (RTI: Pallet, khay nhựa, phuy) bằng mã QR/Barcode quét qua Camera điện thoại (GĐ 2-4)<br>- **Toàn bộ phần cứng Cảm biến nhiệt/ẩm IoT 4G kho lạnh/thùng xe & Cổng đọc thẻ RFID cố định được triển khai tập trung ở Giai đoạn 5** | P3 | Phân tích chuỗi thời gian (Time-series Anomaly Detection) phát hiện sớm hư hỏng giàn lạnh (GĐ 5). |
| **16** | **Chuỗi cung ứng Xanh & ESG** | - Đo lường lượng phát thải CO2 phương tiện vận chuyển bằng thuật toán phần mềm (theo chuẩn quốc tế GLEC & ISO 14064 dựa trên số km xe chạy từ GPS điện thoại tài xế và định mức xe - **không cần cảm biến vật lý**, triển khai GĐ 4)<br>- Thuật toán điều hướng xe giảm phát thải (Eco-Routing)<br>- Báo cáo tuân thủ tiêu chuẩn môi trường & tái chế phế liệu | P2 | Mô hình thuật toán tính toán dấu chân carbon tự động theo tiêu chuẩn quốc tế ISO 14064 & GLEC Framework. |
| **17** | **Tài chính Chuỗi cung ứng (SCF)** | - Chiết khấu thanh toán sớm (Dynamic Discounting)<br>- Kết nối tài trợ vốn dựa trên PO (Invoice Factoring)<br>- Chấm điểm rủi ro tín dụng đại lý B2B (AI Credit Scoring)<br>*(Phần mềm nghiệp vụ & kết nối ngân hàng, triển khai ở Giai đoạn 4)* | P2 | AI Credit Risk Model phân tích dòng tiền và lịch sử giao dịch để đề xuất hạn mức công nợ an toàn. |
| **18** | **Control Tower & Điều hành AI** | - Dashboard 360° tổng quan (Đơn hàng, Kho, Xe, OEE)<br>- Trợ lý ảo điều phối vận hành (Autonomous Operations Copilot)<br>- Phát hiện bất thường & Dự báo điểm nghẽn chuỗi cung ứng<br>- Phân quyền RBAC 8 vai trò hệ thống chuẩn hóa (ADM, SAL, ENG, WHS, PRD, DSP, DRV, PRT) & Nhật ký Audit Trail | **P0 (Lõi)** | AI Agent tự động phát hiện trễ đơn/thiếu xe để đưa ra giải pháp điều chỉnh ca làm việc hoặc đổi nhà xe. |
| **19** | **Báo cáo BI & Trung tâm Thông báo** | - Bộ chỉ số KPI Logistics (Lead time, Order Fill Rate, On-time In-full OTIF $\ge 96\%$, Chi phí cước/tấn-km)<br>- Báo cáo chi phí lưu kho & Phân tích doanh thu/biên lợi nhuận gộp theo nhóm ngành phôi<br>- Trung tâm thông báo & Cảnh báo khẩn cấp đa kênh (Web, Email, SMS, Zalo ZNS) | **P0 - P1** | BI Dashboard tự động tổng hợp số liệu đa chiều theo thời gian thực; Cảnh báo đa kênh thông minh. |

---

## 3. THIẾT KẾ KIẾN TRÚC TOÀN HỆ THỐNG (SYSTEM ARCHITECTURE)

Hệ thống được thiết kế theo mô hình **Modular Monolith chuyển tiếp Event-Driven Microservices**, bảo đảm tốc độ phát triển thần tốc ở giai đoạn đầu nhưng sẵn sàng mở rộng quy mô lớn (Horizontal Scalability) khi dữ liệu tăng cao.

```mermaid
flowchart TD
    subgraph Client_Layer ["TẦNG GIAO DIỆN (CLIENTS)"]
        WEB_ADMIN["Web Admin & Control Tower (Next.js 15)"]
        WEB_CAD["Web Kỹ thuật Dual-Screen Review (Canvas / PDF.js)"]
        MOBILE_DRIVER["Mobile App Tài xế & Giao vận (Flutter / Offline-first)"]
        PDA_WAREHOUSE["Mobile / PDA Kho quét Barcode (Flutter)"]
        PORTAL_VENDOR["Vendor & Customer Self-Service Portal"]
    end

    subgraph Gateway_Layer ["API GATEWAY & BẢO MẬT"]
        APIGW["Traefik / NGINX API Gateway & Load Balancer"]
        AUTH["Auth & IAM Service (OAuth2 / JWT / RBAC 8 vai trò)"]
    end

    subgraph Service_Mesh ["TẦNG DỊCH VỤ NGHIỆP VỤ (CORE SERVICES)"]
        SRV_OMS["Order Management Service (OMS)"]
        SRV_ENG["Engineering & Parametric BOM Engine"]
        SRV_WMS["Warehouse Management Service (WMS & Dual UoM)"]
        SRV_TMS["Transport & Fleet Management Service (TMS)"]
        SRV_MES["Manufacturing & Dispatching Service (MES)"]
        SRV_SCM["Procurement & Vendor Service (SRM)"]
        SRV_FIN["Billing, Costing & CPQ Service"]
    end

    subgraph Event_Driven ["MESSAGE BROKER & EVENT STREAM"]
        KAFKA["Redis BullMQ / Apache Kafka Event Bus"]
    end

    subgraph AI_Pipeline ["TẦNG XỬ LÝ TRÍ TUỆ NHÂN TẠO (AI WORKERS)"]
        AI_VISION["AI Document & CAD Vision Parser (Gemini 1.5 + OpenCV)"]
        AI_VRP["AI Route Optimization & Nesting Engine (OR-Tools)"]
        AI_ANALYTICS["Predictive Analytics & Forecasting (Scikit-learn/PyTorch)"]
        AI_COPILOT["Operations Copilot Agent (LangChain / LangGraph)"]
    end

    subgraph Data_Layer ["TẦNG CƠ SỞ DỮ LIỆU & LƯU TRỮ (POLYGLOT PERSISTENCE)"]
        DB_MAIN[("PostgreSQL 16+ (Transactional, JSONB, pg_trgm)")]
        DB_TIME[("TimescaleDB (IoT Sensors & GPS Realtime)")]
        DB_CACHE[("Redis 7+ (Distributed Cache & Lock)")]
        STORAGE[("MinIO / AWS S3 (CAD Drawings, Docs, POD Images)")]
    end

    WEB_ADMIN --> APIGW
    WEB_CAD --> APIGW
    MOBILE_DRIVER --> APIGW
    PDA_WAREHOUSE --> APIGW
    PORTAL_VENDOR --> APIGW

    APIGW --> AUTH
    APIGW --> SRV_OMS
    APIGW --> SRV_ENG
    APIGW --> SRV_WMS
    APIGW --> SRV_TMS
    APIGW --> SRV_MES
    APIGW --> SRV_SCM
    APIGW --> SRV_FIN

    SRV_OMS -.-> KAFKA
    SRV_ENG -.-> KAFKA
    SRV_WMS -.-> KAFKA
    SRV_TMS -.-> KAFKA
    SRV_MES -.-> KAFKA
    
    KAFKA --> AI_VISION
    KAFKA --> AI_VRP
    KAFKA --> AI_ANALYTICS
    KAFKA --> AI_COPILOT

    SRV_OMS --> DB_MAIN
    SRV_ENG --> DB_MAIN
    SRV_WMS --> DB_MAIN
    SRV_TMS --> DB_TIME
    SRV_OMS --> DB_CACHE
    AI_VISION --> STORAGE
    SRV_TMS --> STORAGE
```

### 3.1. Các nguyên tắc kiến trúc cốt lõi:
1. **Kiến trúc dữ liệu phân tán có chủ quyền (Bounded Context):** Mỗi phân hệ (Order, Technical, Inventory, Logistics) làm chủ bảng dữ liệu nghiệp vụ của mình, hạn chế khóa bảng liên phòng ban bằng cách sử dụng bất đồng bộ (Asynchronous Event).
2. **Cơ chế Khóa giữ phân bổ hàng (Stock Reservation Engine):** Tách biệt rõ giữa Tồn kho vật lý (`physical_qty`), Tồn kho khóa giữ (`reserved_qty`), Tồn kho khả dụng (`available_qty`) và Tồn kho trên đường về (`in_transit_qty`).
3. **Kiến trúc Đơn vị tính kép (Dual UoM Core Engine):** Mọi giao dịch kho và đơn hàng lưu trữ song song Đơn vị thương mại (Cây, Tấm, Kiện) và Trọng lượng thực tế (Kg, Tấn) kèm tỷ lệ chuyển đổi động và biên độ dung sai.
4. **Offline-First cho Mobile:** Ứng dụng Tài xế và PDA Kho hỗ trợ lưu trữ cục bộ (Isar DB / SQLite), tự động đồng bộ lên máy chủ khi vào vùng có sóng mạng 4G/WiFi.
5. **Chuẩn hóa Single Source of Truth Order Lifecycle Enum:** Toàn hệ thống áp dụng thống nhất 1 bộ mã Enum trạng thái đơn hàng: `DRAFT`, `PENDING_REVIEW`, `CONFIRMED`, `STOCK_CHECKING`, `IN_PRODUCTION`, `PRODUCED`, `STAGED_FOR_DELIVERY`, `IN_TRANSIT`, `DELIVERED`, `DELIVERY_FAILED`, `COMPLETED`, `CANCELLED`.
6. **Kiến trúc CSDL Lai Hybrid (Relational + JSONB Immutability):** Dữ liệu cấu hình template dự toán lưu dạng quan hệ, còn toàn bộ cây tính toán dự toán CPQ chi tiết lưu trong trường `breakdownData Json` có đánh index GIN, bảo đảm tính bất biến tuyệt đối của bản chụp Snapshot khi đơn chuyển `CONFIRMED`.

---

## 4. STACK CÔNG NGHỆ CHI TIẾT (TECHNOLOGY STACK)

| Thành phần | Công nghệ lựa chọn | Lý do chọn lựa & Lợi thế cạnh tranh |
|---|---|---|
| **Web Frontend** | **React 19 / Next.js 15 (App Router)** | Tối ưu hóa SEO cho Portal công khai, Server Components tăng tốc độ tải trang, hệ sinh thái component khổng lồ. |
| **State & UI Kit** | **TailwindCSS v4 + Shadcn UI + TanStack Table / Query** | Giao diện hiện đại, dễ tuỳ biến sâu cho các bảng dữ liệu doanh nghiệp hàng nghìn dòng, hiệu năng cực cao. |
| **Canvas & Viewer** | **`pdfjs-dist` + SVG Annotation Layer + Fabric.js** | Hiển thị bản vẽ CAD/PDF khổ lớn mượt mà, hỗ trợ phóng to/thu nhỏ (Zoom/Pan) và vẽ điểm chạm (Hotspots) 2 chiều chuẩn xác. |
| **Bản đồ & GIS** | **Mapbox GL JS / OpenStreetMap + Leaflet** | Hiển thị lộ trình xe chạy mượt mà, hỗ trợ cụm điểm giao hàng (Clustering) và theo dõi GPS xe theo thời gian thực. |
| **Mobile App** | **Flutter 3.x (Dart)** | Đơn codebase cho cả iOS và Android, hiệu năng render 60fps mượt mà, hỗ trợ tương tác phần cứng tốt (Camera, GPS, Bluetooth máy in di động). |
| **Backend Core** | **Node.js (NestJS / TypeScript)** | Cấu trúc module chặt chẽ phong cách Enterprise (giống Angular), định kiểu tĩnh an toàn, thư viện hỗ trợ doanh nghiệp phong phú. |
| **AI & Tối ưu hóa** | **Python (FastAPI)** | Môi trường tối ưu cho các tác vụ tính toán nặng, tích hợp OpenCV xử lý ảnh và các mô hình học máy. |
| **Cơ sở dữ liệu chính** | **PostgreSQL 16+** | Hỗ trợ kiểu `JSONB` lưu cấu trúc BOM và cây dự toán CPQ bất biến (`breakdownData`), cột ảo `STORED GENERATED`, tiện ích mở rộng `pg_trgm` cho tìm kiếm mờ Fuzzy Search. |
| **CSDL Chuỗi thời gian**| **TimescaleDB (Postgres Extension)** | Lưu vết hàng triệu điểm dữ liệu GPS tài xế và nhiệt/ẩm cảm biến IoT chuỗi lạnh với tốc độ ghi cực nhanh. |
| **Bộ nhớ đệm & Hàng đợi** | **Redis 7 + BullMQ** | Quản lý hàng đợi xử lý bản vẽ ngầm, lưu phiên đăng nhập và khóa phân tán (Distributed Lock) khi trừ kho. |
| **Object Storage** | **MinIO (On-Premise) / AWS S3** | Lưu trữ an toàn file bản vẽ kỹ thuật, hợp đồng số hóa và ảnh chụp bằng chứng giao hàng POD. |
| **Hạ tầng & Container** | **Docker, Docker Compose / Kubernetes (K8s)** | Đóng gói môi trường đồng nhất giữa Dev và Production, mở rộng quy mô worker xử lý AI linh hoạt. |
| **AI LLM API** | **Google Gemini 1.5 Flash & Pro API** | Cửa sổ ngữ cảnh (Context Window) lớn nhất thị trường (1-2M tokens), khả năng hiểu tài liệu kỹ thuật vượt trội và giá thành rẻ. |
| **Tối ưu Vận chuyển** | **Google OR-Tools / OSRM** | Giải bài toán Định tuyến xe chở hàng có ràng buộc tải trọng và khung giờ giao (CVRPTW) nhanh gấp 10 lần tự viết. |

---

## 5. PHONG CÁCH THIẾT KẾ & HỆ THỐNG GIAO DIỆN (DESIGN SYSTEM & UI/UX STYLE)

Hệ thống hướng tới phong cách **"Modern Industrial Control Tower"** — hiện đại, sang trọng, tinh tế như các nền tảng công nghiệp thế hệ mới (Palantir Foundry, Linear, Datadog), xóa bỏ hoàn toàn định kiến thô cứng, già cỗi của các phần mềm ERP truyền thống.

```
       BẢNG MÀU CHỦ ĐẠO (INDUSTRIAL MODERN PALETTE)
┌─────────────────┬─────────────────┬─────────────────┬─────────────────┐
│ Primary Dark    │ Deep Slate      │ Industrial Cyan │ Electric Indigo │
│ #0B0F17         │ #1E293B         │ #06B6D4         │ #6366F1         │
│ (Nền Control)   │ (Card & Sidebar)│ (Chỉ số & AI)   │ (Hành động CTA) │
├─────────────────┼─────────────────┼─────────────────┼─────────────────┤
│ Success Emerald │ Warning Amber   │ Danger Rose     │ Neutral White   │
│ #10B981         │ #F59E0B         │ #F43F5E         │ #F8FAFC         │
│ (Đạt / Đủ tồn)  │ (Chờ duyệt)     │ (Thiếu hàng/Trễ)│ (Chữ & Nội dung)│
└─────────────────┴─────────────────┴─────────────────┴─────────────────┘
```

### 5.1. Triết lý Thiết kế (Design Principles):
1. **Mật độ thông tin cao nhưng thoáng đãng (High Density, Low Noise):**
   * Doanh nghiệp sản xuất và logistics cần xem nhiều dữ liệu trên 1 màn hình. Thiết kế sử dụng khoảng cách chuẩn mực (Compact padding: 8px, 12px), đường kẻ mảnh mờ (`border-slate-800`), font số liệu cố định chiều rộng (`tabular-nums`) để các cột số căn thẳng tắp.
2. **Giao diện thích ứng Dark/Light Mode chuyên sâu:**
   * Mặc định chế độ **Dark Slate Mode** cho màn hình Trung tâm Điều phối (Control Tower) và Kỹ thuật soi bản vẽ (giúp mắt kỹ sư không bị chói khi làm việc liên tục 8 tiếng).
   * Cung cấp **Light Clean Mode** cho khối văn phòng Kinh doanh, Mua hàng và Kế toán xuất hóa đơn.
3. **Ngôn ngữ Thị giác Phân cấp Màu sắc Nghiêm ngặt (Strict Semantic Colors):**
   * Màu sắc không dùng để trang trí vô tội vạ mà dùng để **chỉ báo trạng thái vận hành tức thì**:
     * 🟢 **Emerald (#10B981):** Đơn đủ tồn kho, QC đạt chuẩn, Lái xe đúng tiến độ.
     * 🟡 **Amber (#F59E0B):** Chờ phê duyệt, Cần đối soát thủ công, Tồn kho chạm ngưỡng an toàn.
     * 🔴 **Rose (#F43F5E):** Thiếu vật tư khi vào chuyền, Chuyến xe nguy cơ trễ hạn SLA, Máy dừng sự cố.
     * 🟣 **Indigo (#6366F1) & Cyan (#06B6D4):** Các vị trí do AI đề xuất hoặc bóc tách tự động cần con người xác nhận.
4. **Thiết kế Ergonomics cho Thiết bị Hiện trường (Mobile & PDA):**
   * Màn hình Tài xế ngoài đường và Thủ kho trong xưởng sử dụng nút bấm to bản (tối thiểu 48px), tương phản cực cao (High Contrast) để nhìn rõ dưới trời nắng gắt hoặc trong góc kho tối.
   * Hỗ trợ thao tác 1 tay (One-handed navigation) và âm thanh phản hồi (Haptic/Beep) khi quét mã thành công.

---

## 6. LỘ TRÌNH TRIỂN KHAI TOÀN BỘ DỰ ÁN 5 GIAI ĐOẠN (ROADMAP 18 THÁNG)

> [!IMPORTANT]
> **CHIẾN LƯỢC TRIỂN KHAI THỰC CHIẾN: PHÂN KỲ MVP 2 PHA GỐI ĐẦU (TWO-PHASE ROLLING MVP STRATEGY)**
> Để giải quyết triệt để sự vênh nhau giữa lộ trình kỹ thuật dài hạn và nhu cầu nghiệm thu cấp bách của doanh nghiệp, Ban Quản trị Dự án chính thức xác lập thứ tự triển khai MVP:
> * **Pha 1 (Sprint 1–4 / 8 tuần) - "Quick-Win Vận hành Kho vận, Đội xe & OMS Cốt lõi (14 tính năng Excel)"**: Triển khai trước 22 màn hình chuẩn (14 Web + 8 Mobile App Tài xế) để quản lý Đơn hàng, Tồn kho, Gom chuyến xe tải và Giao hàng có POD điện tử bằng GPS điện thoại. Tạo dòng tiền và chuyển đổi số khâu giao vận ngoài đường ngay trong 2 tháng đầu.
> * **Pha 2 (Sprint 5–8 / 8 tuần tiếp theo) - "Sản xuất Make-to-Order, Bóc tách CAD AI & CPQ Động"**: Tích hợp Form Báo giá CPQ tính giá động (`SETTING_CUSTOMIZE v2.2`), Màn hình Dual-Screen Soi bản vẽ CAD R&D, Lịch Gantt điều độ và Màn hình Tablet xưởng (16 màn hình).
> * **Giai đoạn 1 đến 4 (Năm 1): 100% PHẦN MỀM THUẦN TÚY & SMARTPHONE TIÊU CHUẨN (KHÔNG CẢM BIẾN).**
> * **Giai đoạn 5 (Năm 2): TRIỂN KHAI TOÀN BỘ PHẦN CỨNG IOT, CẢM BIẾN CÔNG NGHIỆP & THIẾT BỊ NGOẠI VI CHUYÊN DỤNG.**
> 1. **Giai đoạn 1 đến Giai đoạn 4 (Tháng 1 – Tháng 12): 100% PHẦN MỀM THUẦN TÚY & SMARTPHONE TIÊU CHUẨN.**
>    * Toàn bộ hệ thống vận hành hoàn toàn bằng phần mềm máy tính (Web Desktop) và ứng dụng di động trên các thiết bị phổ thông (điện thoại thông minh của tài xế, máy tính bảng của công nhân xưởng/kho).
>    * **Doanh nghiệp KHÔNG CẦN mua sắm, đấu thầu hay lắp đặt bất kỳ thiết bị cảm biến ngoại vi hay phần cứng đắt tiền nào.**
> 2. **Chức năng Định vị GPS Xe tải (TMS - Giai đoạn 2):**
>    * Sử dụng **trực tiếp chip GPS tích hợp sẵn trên điện thoại thông minh của tài xế** thông qua App Mobile Flutter chạy nền (Background Geolocation).
>    * Tài xế chỉ cần cài ứng dụng lên máy cá nhân, hệ thống tự động truyền tọa độ về Web Control Tower — **tiết kiệm 100% chi phí mua thiết bị định vị GPS hộp đen gắn xe**.
> 3. **Thao tác tại Xưởng & Kho (Giai đoạn 2 & 3):**
>    * Quét mã kiện hàng bằng **Camera điện thoại/Tablet** (không cần súng quét laser).
>    * Ghi nhận cân nặng phôi/hàng hóa bằng việc **công nhân đọc số cân và gõ tay vào màn hình** (không cần kéo dây cáp RS-232 kết nối cân).
>    * Đếm chu kỳ dập khuôn (Shot counter) do **phần mềm tự động tính lũy kế từ số lượng hoàn thành của các Lệnh sản xuất (Work Order/MO)** hoặc thợ báo cáo số đếm cơ học cuối ca.
> 4. **Giai đoạn 5 (Tháng 13 – Tháng 18): TRIỂN KHAI TẬP TRUNG TOÀN BỘ PHẦN CỨNG IOT, CẢM BIẾN CÔNG NGHIỆP & THIẾT BỊ NGOẠI VI CHUYÊN DỤNG.**
>    * Khi phần mềm và quy trình sản xuất đã đi vào nề nếp ổn định sau 1 năm, toàn bộ các hạng mục phần cứng cảm biến (Cảm biến rung động & nhiệt độ máy CNC, Cảm biến tiệm cận đếm chu kỳ dập khuôn, Cảm biến nhiệt/ẩm IoT Chuỗi lạnh, Camera công nghiệp Vision AI băng chuyền, Tích hợp cân sàn RS-232, Cổng đọc RFID cho Pallet) sẽ được triển khai đồng loạt và chuyên nghiệp.

```
NĂM 1: 100% PHẦN MỀM & SMARTPHONE TIÊU CHUẨN (KHÔNG CẢM BIẾN)                       NĂM 2: PHẦN CỨNG IOT
┌───────────────────────┬───────────────────────┬───────────────────────┬───────────────────────┬───────────────────────┐
│ GIAI ĐOẠN 1 (T1-T2)   │ GIAI ĐOẠN 2 (T3-T4.5) │ GIAI ĐOẠN 3 (T5-T7)   │ GIAI ĐOẠN 4 (T8-T10)  │ GIAI ĐOẠN 5 (T11-T16) │
│ PHA 1: MVP KHO, XE,   │ PHA 2: BÓC TÁCH CAD,  │ Sản xuất MES & QC,    │ Tối ưu AI VRP, Vendor │ TOÀN BỘ PHẦN CỨNG IOT │
│ OMS & MOBILE POD      │ CPQ & MAKE-TO-ORDER   │ Bảo trì & Đấu thầu    │ Portal, ESG Thuật toán│ CẢM BIẾN CÔNG NGHIỆP  │
│ (22 màn hình Web/App) │ (16 màn hình Web/Tab) │ (100% Không cảm biến) │ & Tài chính SCF       │ & THIẾT BỊ NGOẠI VI   │
└───────────────────────┴───────────────────────┴───────────────────────┴───────────────────────┴───────────────────────┘
```

---

### 📍 GIAI ĐOẠN 1: NỀN TẢNG CỐT LÕI & QUICK-WIN MVP KHO VẬN, XE TẢI & MOBILE POD (THÁNG 1 – THÁNG 2 / 8 TUẦN)
* **Trọng tâm chiến lược:** Đưa ngay hệ thống vào thực tế để giải quyết nỗi đau lớn nhất: Quản lý Đơn hàng (OMS), Cân đối Tồn kho (WMS), Gom chuyến xe tải (TMS) và Giám sát giao nhận bằng GPS điện thoại tài xế có Bằng chứng giao hàng POD điện tử (14 tính năng cốt lõi theo Sheet *Cốt lõi* của Excel).
* **Quy mô bàn giao:** Đúng **22 màn hình Figma chuẩn xác** (14 Web Control Tower + 8 Mobile App Tài xế Flutter) như quy định tại Mục 16 của Sitemap.
* **Chiến lược phần cứng:** 100% Web Desktop & Smartphone tài xế (dùng GPS và Camera có sẵn trên điện thoại cá nhân, chi phí thiết bị ngoại vi = 0 VNĐ).
* **Quy mô đội ngũ:** 5 nhân sự (1 Tech Lead / Fullstack, 1 Mobile Flutter Dev, 1 Frontend Web Dev, 1 Backend Dev, 1 Product Owner).
* **Mục tiêu KPI:** Giảm 100% biên bản giao hàng giấy nhờ POD điện tử; Giám sát 100% vị trí xe theo thời gian thực; Cảnh báo trễ SLA trước 60 phút; Tốc độ lên đơn có PO Reader < 30 giây.

#### Bảng phân rã công việc chi tiết theo Sprint (Work Breakdown Structure - Pha 1):

| Thời gian | Sprint / Hạng mục | Nhiệm vụ Backend & Database | Nhiệm vụ Frontend (Web Control Tower) | Ứng dụng Di động Tài xế (Flutter) & AI | Kết quả đầu ra (Deliverable) |
|---|---|---|---|---|---|
| **Tuần 1 – 2** | **Sprint 1: Nền tảng hạ tầng, CSDL Core & Phân quyền RBAC** | - Dựng Docker Compose (Postgres 16, Redis, MinIO).<br>- Tạo Schema CSDL chuẩn hóa: `users`, `roles`, `customers`, `items`, `inventory`, `orders`, `trips`, `trip_stops`.<br>- Viết API Auth (JWT, 2FA), Master Data SKU (hỗ trợ Dual UoM) và phân quyền 8 vai trò RBAC. | - Khởi tạo Next.js 15 App Router + TailwindCSS v4.<br>- Thiết lập Design System Modern Slate (Dark/Light mode).<br>- Xây dựng màn hình Đăng nhập (`SCR-01`), Khung Sidebar, Header điều hướng và Quản lý Người dùng/Vật tư (`SCR-15`). | - Thu thập 30 file PO/Hợp đồng mẫu tiếng Việt dạng PDF và ảnh scan.<br>- Khởi tạo kiến trúc dự án Flutter 3.x (Offline-first, cấu hình quyền Camera, GPS chạy nền). | Môi trường Dev chạy đồng nhất; Hệ thống Database sẵn sàng; Khung Web và App đăng nhập thành công. |
| **Tuần 3 – 4** | **Sprint 2: Quản lý Đơn hàng (OMS Hub), AI PO Reader & Tồn kho WMS** | - Viết API CRUD đơn hàng, bộ lọc phân cấp đa năng, timeline trạng thái 11 mã enum.<br>- Module AI OCR (Python FastAPI + Gemini 1.5 Flash): Bóc tách file PO PDF/ảnh scan tự điền form đơn nháp.<br>- API Cân đối tồn kho theo SKU, Lô, Hạn dùng và Đơn vị tính kép (Dual UoM: Cây/Tấm vs Kg).<br>- API Tạo Pick-list nhặt hàng xuất kho. | - Xây dựng Dashboard Control Tower tinh gọn (`SCR-02`) & Trung tâm Thông báo (`SCR-03`).<br>- Màn hình Khách hàng CRM (`SCR-04`).<br>- Màn hình Danh sách Đơn hàng OMS Hub (`SCR-05`) & Tạo đơn kèm Đọc PO AI (`SCR-06`).<br>- Màn hình Chi tiết đơn 360° (`SCR-07`) & Gộp/Tách đơn (`SCR-08`).<br>- Màn hình Tồn kho (`SCR-09`) & Pick-list xuất kho (`SCR-10`). | - Tinh chỉnh prompt OCR tiếng Việt: Đọc đúng số lượng, quy cách, mã hàng đạt độ chính xác > 92%.<br>- Tự động tô đỏ cảnh báo dòng hàng trong PO có đơn giá thấp hơn bảng giá niêm yết. | Tạo đơn hàng thủ công hoặc đọc tự động từ PDF trong 5 giây; Quản lý tồn kho và xuất Pick-list kho trơn tru. |
| **Tuần 5 – 6** | **Sprint 3: Quản lý Đội xe, Gom chuyến TMS & Ứng dụng Tài xế Mobile** | - Xây dựng CSDL Quản lý xe (`vehicles`) và tài xế (`drivers`).<br>- Bảng tính cước vận chuyển theo km, khu vực và phụ phí.<br>- Thuật toán Gom đơn vào chuyến xe (Heuristic Trip Dispatcher): Gom 5–10 đơn cùng cung đường vào 1 chuyến giao.<br>- WebSocket Gateway: Kết nối liên tục với App Tài xế để nhận tọa độ GPS (30s/lần) và lưu vào TimescaleDB. | - Màn hình Quản lý Đội xe & Tài xế (`SCR-11`).<br>- Trung tâm Gom đơn & Lập chuyến xe tải (`SCR-12`).<br>- Màn hình Danh sách chuyến xe (`SCR-13`). | - Xây dựng 4 màn hình Flutter: Đăng nhập tài xế (`DRV-01`), Trang chủ ca làm việc & Nhận chuyến (`DRV-02`), Chi tiết lộ trình & Google Maps dẫn đường (`DRV-03`), Chi tiết điểm giao & danh sách kiện hàng (`DRV-04`).<br>- Service định vị GPS chạy ngầm (Background Geolocation) tiết kiệm pin. | Điều phối viên gom đơn, phân tài xế thành công; Tài xế nhận chuyến trên điện thoại và bật định vị GPS. |
| **Tuần 7 – 8** | **Sprint 4: Mobile POD Điện tử, Radar GPS Mapbox, COD & UAT Pha 1** | - API tiếp nhận ảnh chụp bằng chứng giao hàng, lưu MinIO/S3.<br>- API ký điện tử Touch Signature & mã OTP xác nhận.<br>- Cập nhật trạng thái đơn tự động: `IN_TRANSIT` $\rightarrow$ `DELIVERED` (hoặc `DELIVERY_FAILED`).<br>- Module Đối soát cước vận chuyển & Quyết toán quỹ tiền mặt COD.<br>- Thuật toán phát hiện xe chậm tiến độ, bắn cảnh báo trễ SLA trước 60 phút. | - Bản đồ Radar GPS Mapbox GL JS thời gian thực (`SCR-13`).<br>- Màn hình Tra cứu POD điện tử & Quyết toán cước/COD (`SCR-14`). | - Hoàn thiện 4 màn hình Flutter còn lại: Xác nhận POD (Chụp ảnh + Ký tên + OTP) (`DRV-05`), Báo cáo giao hàng thất bại (`DRV-06`), Ví tiền mặt COD (`DRV-07`), Đồng bộ ngoại tuyến Offline Hub (`DRV-08`).<br>- Chạy UAT thử nghiệm 20 chuyến giao thực tế. | **Milestone 1:** Hoàn tất 100% Pha 1 (22 Màn hình Figma). Chuỗi vận hành Đơn hàng $\rightarrow$ Xuất kho $\rightarrow$ Giao xe $\rightarrow$ POD di động khép kín hoàn toàn. |

---

### 📍 GIAI ĐOẠN 2: MAKE-TO-ORDER MVP, BÓC TÁCH BẢN VẼ CAD AI & CPQ ĐỘNG (THÁNG 3 – THÁNG 4.5 / 10 TUẦN)
* **Trọng tâm chiến lược:** Tích hợp phân hệ Kỹ thuật R&D chuyên sâu: Báo giá CPQ tính giá động đa biến (`SETTING_CUSTOMIZE v2.2`), Bóc tách bản vẽ kỹ thuật AI (RoI Cropping khung tên & bảng kê), Màn hình Soi bản vẽ tương tác Dual-Screen Review (Human-in-the-Loop), Khóa giữ tồn kho (Stock Reservation), Lịch Gantt điều độ và Màn hình Tablet thợ xưởng.
* **Quy mô bàn giao:** Bổ sung thêm **16 màn hình chuyên sâu** (14 Web chuyên sâu + 2 Tablet xưởng) như đặc tả tại Mục 16.3 của Sitemap.
* **Quy mô đội ngũ:** 6 nhân sự (+1 AI/ML Engineer chuyên sâu Computer Vision, +1 Frontend Canvas Specialist).
* **Mục tiêu KPI:** Thời gian bóc tách 1 bản vẽ CAD/PDF < 10 giây; Độ chính xác nhận diện chi tiết BOM $\ge 90\%$; Rút ngắn thời gian lập báo giá CPQ từ 2 ngày xuống 5 phút.

#### Bảng phân rã công việc chi tiết theo Sprint (Work Breakdown Structure - Pha 2):

| Thời gian | Sprint / Hạng mục | Nhiệm vụ Backend & Database | Nhiệm vụ Frontend (Web & Tablet) | AI & Tích hợp Pipeline | Kết quả đầu ra |
|---|---|---|---|---|---|
| **Tuần 9 – 10** | **Sprint 5: CPQ Estimation Engine & Cài đặt Cá nhân hóa (Setting v2.2)** | - Triển khai CSDL Hybrid CPQ: Bảng quan hệ kết hợp trường `breakdownData Json` có index GIN.<br>- Động cơ công thức Sandbox (Formula Engine bằng `mathjs`): Tính diện tích phôi, khối lượng, tỷ lệ hao hụt Dual UoM, phí Setup cố định.<br>- API Quản lý Bảng giá có Ngày hiệu lực (`effectiveDate`, `expirationDate`). | - Màn hình Báo giá CPQ (`/crm/quotes`, `/crm/quotes/create`).<br>- 4 Màn hình Cài đặt Cá nhân hóa Doanh nghiệp (`/settings/cpq-templates`, `/settings/formula-engine`, `/settings/pricing-policies`, `/settings/custom-fields`). | - Tinh chỉnh giải thuật nhận diện vùng Khung tên (Title Block) bằng OpenCV RoI Cropping.<br>- Prompt Gemini 1.5 Pro: Trích xuất mã bản vẽ, tên chi tiết, mác thép chính xác > 95%. | Nhân viên kinh doanh tạo báo giá CPQ tính giá động tự động, cấu hình công thức không cần sửa code. |
| **Tuần 11 – 12** | **Sprint 6: Bóc tách Bảng kê BOM & Khóa giữ kho (Stock Reservation)** | - API tiếp nhận bóc tách toàn bộ danh sách linh kiện từ bản vẽ.<br>- Thuật toán so khớp chuỗi `pg_trgm` + Levenshtein đối soát tên vật liệu với mã kho SKU.<br>- Module Khóa giữ kho: Đủ tồn $\rightarrow$ `RESERVED`; Thiếu tồn $\rightarrow$ `SHORTAGE` (tự động sinh PR Mua hàng & Lệnh MO nháp). | - Dựng khung màn hình chia đôi Dual-Screen Layout: Trái xem bản vẽ, Phải bảng BOM.<br>- Hiển thị cảnh báo màu vàng/đỏ cho các dòng có độ tin cậy < 75%. | - Module trích xuất bảng biểu (Table Extraction) bóc tách toàn bộ linh kiện và tính tọa độ hộp bao `normalized_box` (`0.0 - 1.0`). | Upload bản vẽ kỹ thuật, tự động sinh BOM và đối chiếu tồn kho trong < 15 giây. |
| **Tuần 13 – 14** | **Sprint 7: Dual-Screen Review (Human-in-the-Loop) & Hotspots 2 chiều** | - API cập nhật BOM nháp: Thêm/sửa/xóa dòng, đổi mác thép.<br>- API Chốt duyệt đơn (`DRAFT` $\rightarrow$ `CONFIRMED`): Khóa cứng snapshot dự toán chi phí bất biến phục vụ kiểm toán.<br>- Cơ chế In-Flight Draft handling: Cảnh báo khi công thức giá thay đổi giữa chừng. | - Tích hợp bộ xem bản vẽ tương tác bằng `pdfjs-dist` + SVG Annotation Layer + Fabric.js (Zoom/Pan mượt mà trên bản vẽ A0/A1 nặng).<br>- Tự động vẽ bounding boxes phủ lên chi tiết bản vẽ.<br>- **Đồng bộ 2 chiều:** Click chi tiết trên bản vẽ $\rightarrow$ Highlight dòng BOM; Click dòng BOM $\rightarrow$ Bản vẽ tự zoom đến chi tiết. | - Thu thập phản hồi sửa đổi của kỹ sư để tự động học vào từ điển đồng nghĩa (Fuzzy Dictionary). | Kỹ sư kiểm tra bản vẽ, đối chiếu AI, sửa đổi và chốt duyệt đơn kỹ thuật trong < 2 phút. |
| **Tuần 15 – 16** | **Sprint 8: Điều độ Xưởng (Gantt MO), Tablet Thợ máy & UAT Pha 2** | - Thuật toán điều độ Lệnh sản xuất MO theo cụm máy (Cắt Laser, Chấn CNC, Hàn, Sơn).<br>- Quản lý định mức thời gian gia công (Cycle time, Setup time).<br>- API ghi nhận sản lượng hoàn thành và báo dừng máy sự cố (Downtime). | - Màn hình Lập lịch Gantt điều độ xưởng (`/manufacturing/dispatcher`).<br>- **Màn hình Tablet Phân xưởng (Paperless Terminal):** Màn hình cảm ứng khổ lớn cho thợ xem bản vẽ tại máy, bấm bắt đầu/kết thúc gia công. | - Chạy UAT thực chiến với 50 bản vẽ cơ khí mẫu từ nhà máy đối tác.<br>- Đo lường thời gian thao tác và hiệu năng bóc tách. | **Milestone 2:** Hoàn tất 100% Pha 2 (Tổng cộng 38 màn hình). Khép kín toàn diện luồng: Báo giá CPQ $\rightarrow$ Bóc tách CAD $\rightarrow$ Sản xuất xưởng $\rightarrow$ Giao hàng POD. |

---

### 📍 GIAI ĐOẠN 3: SẢN XUẤT (MES), QUẢN LÝ CHẤT LƯỢNG (QC) & MUA HÀNG (THÁNG 7 – THÁNG 9 / 12 TUẦN)
* **Trọng tâm chiến lược:** Chuyển đổi xưởng sản xuất sang mô hình không giấy tờ (Paperless Shopfloor); kiểm soát chất lượng từ NVL đầu vào đến thành phẩm xuất xưởng; số hóa khâu mua sắm.
* **Chiến lược phần cứng:** **100% phần mềm Web & Tablet tiêu chuẩn, KHÔNG cảm biến**. Thợ bấm nút trên màn hình cảm ứng xưởng, nhập cân nặng thủ công, đếm số nhát dập khuôn tự động từ Lệnh sản xuất MO hoặc nhập tay. Toàn bộ cảm biến rung/nhiệt, camera công nghiệp, cân sàn RS-232 được để lại Giai đoạn 5.
* **Quy mô đội ngũ:** 8 nhân sự (+1 MES Industry Specialist, +1 Senior Quality Assurance Tester).
* **Mục tiêu KPI:** Giảm 90% giấy tờ ghi chép tại xưởng; Giám sát chỉ số OEE máy móc ≥ 80%; 100% lô hàng có thể truy xuất ngược phả hệ nguồn gốc trong < 10 giây.

#### Bảng phân rã công việc chi tiết:

| Tháng | Hạng mục nghiệp vụ | Chi tiết kỹ thuật hệ thống | Giao diện người dùng & Nghiệp vụ xưởng | Kết quả đầu ra |
|---|---|---|---|---|
| **Tháng 7 (T27 – T30)** | **Điều hành Sản xuất Xưởng (MES Chuyên sâu)** | - Quản lý máy móc theo từng tổ đội/phân xưởng (Cắt Laser, Chấn CNC, Hàn robot, Sơn tĩnh điện, Lắp ráp).<br>- Thuật toán điều độ Lệnh sản xuất (MO Dispatching): Phân bổ lệnh vào từng máy dựa trên năng lực và khuôn gá sẵn có.<br>- Quản lý định mức thời gian gia công (Cycle time, Setup time).<br>- Theo dõi trạng thái máy: Đang chạy, Chờ khuôn, Dừng sự cố (Downtime). Tự động tính toán chỉ số OEE (Khả dụng, Hiệu suất, Chất lượng) dựa trên dữ liệu báo cáo từ màn hình xưởng. | - **Trạm Màn hình Xưởng (Paperless Terminal):** Màn hình máy tính/tablet cảm ứng đặt tại từng cụm máy.<br>- Thợ bấm "Bắt đầu gia công", xem bản vẽ kỹ thuật trực tiếp trên màn hình (không cần in giấy A3 mang vào xưởng).<br>- Thợ nhập số lượng hoàn thành và số phế phẩm sau mỗi ca.<br>- Nút bấm báo sự cố dừng máy khẩn cấp để gọi kỹ thuật viên sửa chữa (chưa cần cảm biến IoT gắn vào máy). | Quản đốc theo dõi toàn bộ phân xưởng thời gian thực; loại bỏ hoàn toàn tình trạng thất lạc bản vẽ giấy hoặc báo cáo sản lượng ảo. |
| **Tháng 8 (T31 – T34)** | **Quản lý Chất lượng (QA/QC) & Bảo trì CMMS** | - **Phân hệ QA/QC toàn diện:**<br>  - Khai báo tiêu chuẩn kiểm tra đầu bài FAI (First Article Inspection).<br>  - Nhật ký kiểm tra 3 chặng: IQC (NVL đầu vào) → PQC (Bán thành phẩm trên chuyền) → OQC (Thành phẩm xuất xưởng).<br>  - Tích hợp OCR bóc tách chứng chỉ chất lượng CO/CQ từ nhà cung cấp, tự động gán thông số tiêu chuẩn vào số lô hàng.<br>- **Phân hệ Bảo trì Thiết bị (CMMS):**<br>  - Quản lý khuôn dập, đồ gá: Đếm số nhát dập (Shot counter) tự động bằng thuật toán tích lũy từ Lệnh MO đã hoàn thành hoặc thợ nhập số đếm cơ học cuối ca.<br>  - Lập lịch bảo dưỡng định kỳ và phân công kỹ thuật viên. | - Màn hình QC nhập biên bản kiểm tra bằng máy tính bảng; hỗ trợ chụp ảnh khuyết tật sản phẩm bằng camera máy tính bảng.<br>- Kiểm tra trọng lượng NVL: Công nhân cân trên cân cơ/cân điện tử hiện có rồi nhập số cân thủ công vào form.<br>- **Cổng Tra cứu Chất lượng QR Public:** Khách hàng hoặc chủ đầu tư quét mã QR trên tem nhãn sản phẩm để xem toàn bộ chứng chỉ CO/CQ, mác thép và biên bản nghiệm thu xuất xưởng. | Hồ sơ chất lượng minh bạch 100%; giảm 50% sự cố hỏng hóc máy móc bất ngờ nhờ bảo trì chủ động. |
| **Tháng 9 (T35 – T38)** | **Quản lý Nhà cung cấp (SRM) & Mua hàng Tự động** | - **Cổng Đấu thầu Mua hàng (e-RFQ Portal):** Cho phép phòng Mua hàng gửi yêu cầu báo giá hàng loạt tới danh sách NCC qua email/hệ thống.<br>- Tự động tổng hợp và sinh bảng so sánh giá, thời gian giao hàng và điều khoản thanh toán.<br>- **AI-MRP Engine:** Tự động quét toàn bộ đơn hàng trong 30 ngày tới + định mức BOM để gom nhu cầu các loại thép, ốc vít dùng chung, tối ưu hóa số lượng đặt hàng tối thiểu (MOQ) để lấy chiết khấu lớn nhất.<br>- Đánh giá và xếp hạng NCC định kỳ (KPI Scorecard). | - Giao diện phòng Mua hàng: Bảng đề xuất mua hàng tự động (chỉ cần bấm 1 nút để sinh hàng loạt PO gửi nhà cung cấp).<br>- Bảng xếp hạng đối tác cung ứng uy tín (Rating sao và chỉ số giao hàng đúng hẹn OTD). | **Milestone 3:** Tự động hóa khâu mua sắm, giảm 5 - 8% giá thành thu mua nguyên vật liệu nhờ gom đơn thông minh. |

---

### 📍 GIAI ĐOẠN 4: TRÍ TUỆ NHÂN TẠO NÂNG CAO, TỐI ƯU TUYẾN (VRP), CỔNG ĐỐI TÁC, ESG THUẬT TOÁN & TÀI CHÍNH SCF (THÁNG 10 – THÁNG 12 / 12 TUẦN)
* **Trọng tâm chiến lược:** Ứng dụng AI toán học để tối ưu chi phí vận hành (xăng xe, quãng đường di chuyển kho); mở rộng cổng kết nối tự động với toàn bộ hệ sinh thái đối tác bên ngoài; triển khai thuật toán tính phát thải khí nhà kính (ESG) và giải pháp Tài chính chuỗi cung ứng (SCF).
* **Chiến lược phần cứng:** **100% phần mềm & giải thuật toán học**. Toàn bộ tính toán CO2 thực hiện trên công thức chuẩn GLEC dựa vào dữ liệu GPS điện thoại tài xế và định mức xe (KHÔNG cần cảm biến gắn ống xả).
* **Quy mô đội ngũ:** 10 nhân sự (+1 Data Scientist / Optimization Engineer, +1 DevOps / Integration Specialist, +1 Financial Software Specialist).
* **Mục tiêu KPI:** Cắt giảm 15 - 20% chi phí nhiên liệu vận chuyển; Giảm 30% thời gian nhặt hàng trong kho; Giảm 40% khối lượng trao đổi thủ công qua email/Zalo với đối tác; Rút ngắn chu kỳ thanh toán cho nhà cung cấp từ 45 ngày xuống còn 24 giờ qua giải pháp SCF.

#### Bảng phân rã công việc chi tiết:

| Tháng | Hạng mục nghiệp vụ | Chi tiết kỹ thuật hệ thống | AI & Thuật toán Tối ưu hóa | Kết quả đầu ra |
|---|---|---|---|---|
| **Tháng 10 (T39 – T42)** | **AI Định tuyến Giao hàng (VRP) & Tối ưu Kho (Slotting AI)** | - Tích hợp giải thuật **Vehicle Routing Problem with Time Windows (VRPTW)** bằng thư viện Google OR-Tools: Tự động giải bài toán phân bổ 200 đơn hàng cho 15 xe tải có trọng tải khác nhau, thỏa mãn ràng buộc: Giờ cấm tải của thành phố, khung giờ nhận hàng của từng khách, sức chứa thùng xe.<br>- **Thuật toán Slotting AI cho Kho:** Phân tích tần suất xuất kho (Fast/Slow-moving SKU) để gợi ý vị trí sắp xếp ô kệ (Bin/Rack), đưa hàng bán chạy ra gần cửa xuất. | - Tích hợp API OSRM (Open Source Routing Machine) tính toán ma trận khoảng cách và thời gian di chuyển thực tế có tính đến mật độ giao thông.<br>- Thuật toán Cross-Docking: Tự động ghép nối đơn hàng xuất với chuyến hàng nhập để bốc hàng trực tiếp từ xe nhập sang xe xuất không qua lưu kho. | Chi phí xăng xe giảm đo lường được 18%; công nhân kho giảm 35% quãng đường đi bộ nhặt hàng mỗi ngày. |
| **Tháng 11 (T43 – T46)** | **Cổng Đối tác (Vendor Portal), EDI & Quản lý Hàng trả (RMA)** | - **Vendor Self-Service Portal:** Cổng thông tin cho nhà cung cấp đăng nhập xác nhận đơn PO, in tem nhãn theo chuẩn nhà máy trước khi giao, tải chứng chỉ CO/CQ.<br>- **Kết nối chuẩn EDI (EDIFACT / ANSI X12):** Tự động nhận PO và truyền hóa đơn điện tử với các tập đoàn/chuỗi bán lẻ lớn.<br>- **Phân hệ Logistics Ngược (RMA Portal):** Tiếp nhận yêu cầu đổi/trả hàng, phân luồng xử lý (tái chế/sửa chữa/nhập kho), tự động sinh Credit Memo giảm trừ công nợ khách hàng. | - AI trích xuất thông minh Hợp đồng & Báo giá (OCR Contract AI): Tự đọc file PDF hợp đồng mua bán, trích xuất bảng giá và cảnh báo các điều khoản phạt bất lợi.<br>- AI Sentiment Analysis: Phân tích cảm xúc khiếu nại để tự động đẩy lên mức ưu tiên xử lý khẩn cấp. | Tự động hóa trao đổi dữ liệu với đối tác; xử lý đổi trả hàng minh bạch, không gây tranh chấp công nợ. |
| **Tháng 12 (T47 – T50)** | **Trợ lý Vận hành Thông minh, ESG Thuật toán & Tài chính SCF** | - **Operations Copilot Agent:** Kết nối LangChain / LangGraph với CSDL PostgreSQL và Redis: Trả lời câu hỏi vận hành bằng tiếng Việt tự nhiên và tự động quét điểm nghẽn mỗi 30 phút.<br>- **Chuỗi cung ứng Xanh & ESG (Thuật toán phần mềm):** Tự động tính toán lượng phát thải CO2 theo tiêu chuẩn quốc tế ISO 14064 và GLEC Framework dựa trên quãng đường GPS xe chạy từ điện thoại tài xế và định mức xe (không cần cảm biến vật lý).<br>- **Tài chính Chuỗi cung ứng (SCF):**<br>  1. Chiết khấu thanh toán sớm (Dynamic Discounting).<br>  2. Bao thanh toán PO (Invoice Factoring) kết nối API ngân hàng.<br>  3. AI Credit Scoring chấm điểm tín dụng đại lý B2B. | - Tích hợp Vector Database (pgvector) để lưu trữ tài liệu quy trình vận hành và tài liệu kỹ thuật ISO.<br>- AI Credit Risk Model phân tích dòng tiền và lịch sử thanh toán đại lý để cấp hạn mức nợ tự động.<br>- Xuất báo cáo kiểm toán phát thải carbon tự động phục vụ chứng nhận xanh. | **Milestone 4:** Hệ thống hoàn thiện 100% phần mềm điều hành thông minh, đạt cấp độ Bán tự vận hành (Autonomous Operations) và sẵn sàng tích hợp phần cứng ở giai đoạn tiếp theo. |

---

### 📍 GIAI ĐOẠN 5: TRIỂN KHAI TOÀN BỘ PHẦN CỨNG IOT, CẢM BIẾN CÔNG NGHIỆP & THIẾT BỊ NGOẠI VI CHUYÊN DỤNG (THÁNG 13 – THÁNG 18 / 24 TUẦN)
* **Trọng tâm chiến lược:** **Giai đoạn chuyên trách phần cứng công nghiệp**. Triển khai mua sắm, lắp đặt và tích hợp toàn bộ các loại cảm biến vật lý, camera công nghiệp, cân điện tử tự động và cổng RFID vào nền tảng phần mềm đã hoàn thiện và ổn định từ Giai đoạn 1 – 4.
* **Quy mô đội ngũ:** 10 nhân sự (Bổ sung Kỹ sư Phần cứng IoT, Chuyên gia Tự động hóa PLC/SCADA và Kỹ sư Computer Vision Công nghiệp).
* **Mục tiêu KPI:** Kiểm soát 100% nhiệt/ẩm chuỗi lạnh (tỷ lệ hư hỏng hàng nhạy cảm = 0%); Tự động hóa 100% việc đếm chu kỳ dập khuôn bằng cảm biến vật lý; Dự đoán hỏng hóc bạc đạn/trục máy CNC trước 14 ngày (PdM); Tự động nhận diện 100% pallet qua cổng RFID không tiếp xúc; Loại bỏ 100% thao tác nhập tay số cân.

#### Bảng phân rã công việc chi tiết theo 3 phân kỳ phần cứng:

| Phân kỳ | Hạng mục phần cứng & cảm biến | Giải pháp Kỹ thuật Phần cứng & Tích hợp | Nghiệp vụ Vận hành Tự động hóa Cao cấp | Kết quả đầu ra |
|---|---|---|---|---|
| **Tháng 13 – 14 (T51 – T58)** | **Cảm biến Chuỗi lạnh IoT & Kết nối Cân sàn điện tử tự động** | - **Cảm biến Kho lạnh & Xe đông lạnh:** Lắp đặt đầu dò cảm biến nhiệt độ & độ ẩm chuẩn công nghiệp (cáp PT100 bọc thép chống nước hoặc cảm biến không dây BLE) trong kho lạnh và thùng xe tải lạnh.<br>- **IoT Gateway 4G/LTE Công nghiệp:** Thu thập dữ liệu nhiệt/ẩm định kỳ 10 giây/lần và truyền liên tục về TimescaleDB qua giao thức MQTT bảo mật TLS.<br>- **Tích hợp Cân sàn điện tử:** Lắp module chuyển đổi RS-232 / Modbus RTU sang Ethernet/WiFi nối trực tiếp đầu cân sàn kho và cân bàn xưởng. | - **Giám sát môi trường thời gian thực:** Cảnh báo đa kênh tức thì (Còi báo động tại kho, App Push, SMS khẩn cấp) khi nhiệt độ kho lệch quá ±1°C so với ngưỡng bảo quản.<br>- **Cân tự động không cần người gõ phím:** Đặt kiện hàng/cuộn thép lên cân, hệ thống WMS và MES tự động đọc số cân chuẩn xác (Dual UoM Kg) điền thẳng vào phiếu nhập kho/lệnh sản xuất. | Giảm thiểu 100% rủi ro hư hỏng hàng nhạy cảm nhiệt độ; loại bỏ 100% sai sót do công nhân ghi nhầm hoặc gian lận số cân hàng hóa. |
| **Tháng 15 – 16 (T59 – T66)** | **Cảm biến Rung/Nhiệt Máy CNC (PdM) & Cảm biến Tiệm cận Đếm khuôn dập** | - **Cảm biến Rung động & Nhiệt độ máy móc:** Gắn cảm biến gia tốc đo rung chấn 3 trục (Triaxial Vibration Sensors) và cảm biến nhiệt độ bề mặt từ tính (Magnetic Surface Temp Sensors) lên động cơ, ổ bi, trục chính của các máy phay, máy tiện, máy cắt CNC và máy dập.<br>- **Cảm biến Tiệm cận Đếm chu kỳ khuôn dập (Shot Counter Sensor):** Lắp cảm biến tiệm cận kim loại (Inductive Proximity Sensor) tại hành trình chuyển động của khuôn dập.<br>- **PLC / Modbus Gateway:** Lắp bộ thu thập dữ liệu công nghiệp tại tủ điện từng máy, kết nối mạng LAN xưởng truyền dữ liệu về hệ thống CMMS. | - **Đếm nhát dập cơ học 100% tự động:** Mỗi lần khuôn hạ xuống dập phôi, cảm biến kích hoạt xung điện gửi thẳng về CMMS, cập nhật tuổi thọ khuôn dập chính xác tuyệt đối mà không cần chờ thợ báo cáo. Tự động khóa lệnh trên hệ thống khi khuôn vượt quá số nhát dập quy định.<br>- **Bảo trì dự đoán (Predictive Maintenance - PdM):** Thuật toán AI phân tích phổ tần số rung động biến đổi Fourier (FFT) và đường cong gia nhiệt bề mặt để phát hiện sớm hiện tượng rơ lắc ổ bi, mòn bạc đạn trước 7 – 14 ngày, cảnh báo kỹ thuật bảo trì thay thế trước khi máy dừng đột ngột giữa ca. | Tăng 20% tuổi thọ khuôn dập; loại bỏ 100% sự cố dừng máy đột ngột trên chuyền gia công CNC. |
| **Tháng 17 – 18 (T67 – T78)** | **Camera Công nghiệp Vision AI Băng chuyền & Cổng đọc RFID Tự động** | - **Hệ thống Vision AI Băng chuyền (Conveyor Vision QC):** Lắp đặt cụm Camera công nghiệp tốc độ cao (GigE Vision / USB3) kết hợp Bộ đèn chiếu sáng chuyên dụng (Dome Light / Coaxial Lighting) lắp đặt phía trên băng chuyền kiểm tra xuất xưởng (OQC).<br>- **Cổng đọc RFID Cố định (Fixed RFID Portal):** Lắp đặt cổng đọc RFID UHF kèm 4 ăng-ten định hướng tại các cửa chính xuất/nhập kho.<br>- **Thẻ RFID UHF Chống kim loại:** Dán trực tiếp lên Pallet, khay nhựa, thùng phuy quay vòng (RTI). | - **Kiểm định ngoại quan tự động (Automated Vision Inspection):** Mô hình Computer Vision (YOLOv10 / OpenCV Edge Detection) soi và phân tích bề mặt chi tiết cơ khí chạy trên băng chuyền ở tốc độ cao; tự động phát hiện vết xước, bavia, móp méo hoặc sai lệch kích thước hình học, tự động kích hoạt tay gạt khí nén loại bỏ sản phẩm lỗi.<br>- **Quét tự động Pallet không tiếp xúc:** Xe nâng chở hàng chỉ cần chạy qua cửa kho với tốc độ 10 km/h, cổng RFID tự động nhận diện và quét đồng thời hàng chục thẻ trên pallet trong < 0.5 giây, tự động hoàn tất phiếu xuất/nhập kho mà nhân viên không cần cầm máy quét từng thùng.<br>- **Nghiệm thu toàn diện:** Load Testing chịu tải 100.000 giao dịch/ngày, đóng gói toàn bộ hệ sinh thái. | **Milestone 5 (Hoàn tất 100% Toàn bộ Dự án):** Nền tảng Enterprise Intelligent Supply Chain OS hoàn chỉnh cấp độ công nghiệp 4.0, kết hợp hoàn hảo giữa Phần mềm điều hành thông minh và Phần cứng cảm biến hiện đại. |

---

### 📍 BẢNG TỔNG HỢP CỘT MỐC NGHIỆM THU THEO TỪNG GIAI ĐOẠN (DEFINITION OF DONE - DoD)

```
[ THÁNG 3.5 ] ──> MILESTONE 1: Hoàn thành MVP Make-to-Order & Bóc tách bản vẽ AI (100% Web thuần, Pilot 2 nhà máy)
[ THÁNG 6.0 ] ──> MILESTONE 2: Khép kín Giao vận TMS, Mobile App Tài xế GPS (Bằng điện thoại xế) & POD điện tử
[ THÁNG 9.0 ] ──> MILESTONE 3: Số hóa 100% Xưởng sản xuất (MES/OEE), Quản lý Chất lượng QC & SRM (Không cảm biến)
[ THÁNG 12.0] ──> MILESTONE 4: Tự động hóa điều hành (AI VRP, Slotting kho, Vendor Portal, AI Copilot, ESG & SCF)
[ THÁNG 18.0] ──> MILESTONE 5: Hoàn thiện Toàn bộ Phần cứng IoT & Cảm biến (Sensor máy CNC, Đếm khuôn, Chuỗi lạnh, Camera AI, Cân sàn, RFID)
```

---
## 7. MA TRẬN NGUỒN LỰC, CHI PHÍ VẬN HÀNH & QUẢN TRỊ RỦI RO

### 7.1. Phân bổ cơ cấu đội ngũ phát triển (R&D Team Sizing):

```
                   CƠ CẤU ĐỘI NGŨ THEO TỪNG GIAI ĐOẠN
Giai đoạn 1 (MVP)     : [4 nhân sự]  (1 Lead, 1 AI, 1 Frontend, 1 PO)
Giai đoạn 2 (TMS/App) : [6 nhân sự]  (+1 Mobile Dev, +1 Backend TMS)
Giai đoạn 3 (MES/WMS) : [8 nhân sự]  (+1 MES Specialist, +1 QC Tester)
Giai đoạn 4 & 5 (AI)  : [10 nhân sự] (+1 Data/IoT Engineer, +1 DevOps/Sec)
```

### 7.2. Dự toán hạ tầng công nghệ (Cloud & AI Infrastructure Cost):
* **Giai đoạn Pilot (Tháng 1 – 6):** Khoảng 300 – 600 USD/tháng (1 cụm máy chủ Hetzner/AWS EC2 chạy PostgreSQL + Redis + MinIO + Chi phí API Gemini 1.5 Flash).
* **Giai đoạn Mở rộng (Tháng 7 – 18):** Khoảng 1.500 – 3.000 USD/tháng (Kubernetes Cluster, TimescaleDB IoT, API Mapbox bản đồ giao vận, Cloud Storage lưu trữ triệu ảnh POD & bản vẽ).

### 7.3. Ma trận Rủi ro & Chiến lược Ứng phó:

| Rủi ro trọng yếu | Ảnh hưởng | Phương án xử lý kiến trúc & vận hành |
|---|:---:|---|
| **Dữ liệu bản vẽ thực tế quá đa dạng, AI đọc sai** | Cao | Giữ vững triết lý Human-in-the-Loop; cơ chế chấm điểm Confidence Score tự động cảnh báo dòng sai để kỹ sư sửa nhanh; xây dựng từ điển Alias SKU học liên tục từ thao tác người dùng. |
| **Tài xế không chịu cài app hoặc tắt định vị GPS** | Cao | Thiết kế app siêu nhẹ, tiết kiệm pin tối đa; gắn quyền lợi tài xế vào việc hoàn thành POD điện tử để nhận thanh toán/chấm công chuyến. |
| **Mất kết nối mạng tại các góc kho sâu hoặc trên đường đèo** | Trung bình | Kiến trúc Offline-First: SQLite/WatermelonDB lưu dữ liệu cục bộ trên điện thoại, tự động đẩy lên máy chủ ngay khi có sóng trở lại. |
| **Phình to phạm vi dự án (Scope Creep) làm trễ deadline** | Rất cao | Tuân thủ nghiêm ngặt lộ trình 5 giai đoạn đã vạch ra; mọi tính năng ngoài phạm vi giai đoạn hiện tại bắt buộc phải đưa vào backlog của giai đoạn sau. |

---

## 8. CẤU TRÚC THƯ MỤC DỰ ÁN TOÀN DIỆN (PROJECT DIRECTORY STRUCTURE)

Hệ thống được tổ chức theo kiến trúc **Monorepo** phân tách rõ ràng giữa Core Business API (NestJS), Web Frontend Control Tower (Next.js 15), AI Python Service và Mobile App (Flutter), giúp toàn bộ đội ngũ phối hợp đồng bộ trên cùng một kho mã nguồn.

```
sago-platform/
│
├── docker-compose.yml              # Dựng toàn bộ hạ tầng: PostgreSQL, Redis, MinIO, TimescaleDB
├── .env.example                    # Biến môi trường mẫu dùng chung cho toàn dự án
├── .gitignore                      # Cấu hình bỏ qua tệp nhị phân, node_modules, .env
├── README.md                       # Tài liệu tổng quan & hướng dẫn khởi chạy nhanh
│
├── backend/                        # API SERVER CHÍNH (Node.js / NestJS / TypeScript)
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── .env.example
│   ├── prisma/                     # ORM Schema & Dữ liệu mẫu (hoặc TypeORM migrations)
│   │   ├── schema.prisma           # CSDL 18 phân hệ (Users, Orders, BOM, Inventory, WMS, TMS...)
│   │   ├── migrations/             # Lịch sử thay đổi cấu trúc bảng CSDL
│   │   └── seed.ts                 # Script khởi tạo tài khoản Admin, Roles & Master Data SKU
│   └── src/
│       ├── main.ts                 # Điểm khởi động NestJS API Server (Cổng 4000)
│       ├── app.module.ts           # Root Module liên kết toàn bộ 18 phân hệ nghiệp vụ
│       ├── common/                 # Tiện ích dùng chung
│       │   ├── decorators/         # @CurrentUser(), @Roles(), @Public()
│       │   ├── guards/             # JwtAuthGuard, RolesGuard (RBAC 8 vai trò chuẩn hóa)
│       │   ├── interceptors/       # TransformResponseInterceptor, LoggingInterceptor
│       │   ├── filters/            # AllExceptionsFilter (Bắt lỗi chuẩn hóa JSON)
│       │   └── pagination/         # Phân trang chuẩn cho các bảng dữ liệu lớn
│       ├── config/                 # Cấu hình Database, Redis, MinIO S3, JWT, BullMQ
│       └── modules/                # CÁC MODULE NGHIỆP VỤ (BOUNDED CONTEXTS)
│           ├── auth/               # Đăng nhập, cấp phát JWT, xác thực đa yếu tố
│           ├── users/              # Quản lý tài khoản, phòng ban & phân quyền RBAC
│           ├── customers/          # Hồ sơ khách hàng B2B/B2C, chính sách giá, hợp đồng
│           ├── technical/          # Quản lý bản vẽ CAD/PDF, BOM tham số, Hotspots
│           ├── orders/             # Tiếp nhận PO, tạo/duyệt đơn hàng, theo dõi tiến độ
│           ├── inventory/          # Tồn kho WMS, Khóa giữ (Reservation), Dual UoM
│           ├── manufacturing/      # Lệnh sản xuất (Work Order/MO), Routing, giám sát OEE
│           ├── transportation/     # Lập chuyến TMS, phân xe/tài xế, tính cước vận chuyển
│           ├── procurement/        # Đề xuất mua hàng (PR), Đơn mua (PO), Đấu thầu RFQ
│           ├── quality/            # Tiêu chuẩn FAI, Nhật ký IQC/PQC/OQC, Quản lý CO/CQ
│           ├── maintenance/        # Bảo trì thiết bị CMMS, shot counter khuôn gá
│           ├── reverse-logistics/  # Quản lý hàng đổi trả RMA, cấp Credit Memo
│           ├── pricing-cpq/        # Báo giá CPQ tính giá động, 12 module Admin cá nhân hóa (v2.2)
│           ├── reports/            # Báo cáo BI Logistics (Lead time, Fill rate, OTIF), Chi phí kho, OEE
│           ├── notifications/      # Trung tâm thông báo & Cảnh báo đa kênh (Web, Email, SMS, Zalo)
│           ├── iot-telemetry/      # Thu thập dữ liệu cảm biến nhiệt/ẩm & GPS thời gian thực
│           └── audit-logs/         # Lưu vết lịch sử thao tác của từng người dùng
│
├── frontend/                       # WEB CONTROL TOWER & REVIEW UI (Next.js 15 / React 19)
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── tailwind.config.ts          # Thiết lập bảng màu Industrial Modern Palette & Dark Mode
│   ├── .env.local.example
│   ├── public/                     # Logo, favicon, file mẫu bản vẽ kỹ thuật
│   └── src/
│       ├── app/                    # Next.js App Router (Layouts & Pages)
│       │   ├── layout.tsx          # Root Layout (Theme Provider, React Query, WebSocket)
│       │   ├── page.tsx            # Dashboard tổng quan điều hành (Control Tower)
│       │   ├── (auth)/             # Màn hình Đăng nhập, Quên mật khẩu
│       │   ├── (dashboard)/        # KHÔNG GIAN LÀM VIỆC CÁC PHÒNG BAN
│       │   │   ├── orders/         # Danh sách & chi tiết đơn hàng
│       │   │   ├── drawings/       # Quản lý bản vẽ kỹ thuật
│       │   │   │   └── [id]/review/# Màn hình Dual-Screen Review (Bản vẽ + Bảng BOM)
│       │   │   ├── inventory/      # Bảng cân đối kho khả dụng, Dual UoM, Pick-list
│       │   │   ├── manufacturing/  # Bảng điều độ phân xưởng & Lệnh sản xuất (MO)
│       │   │   ├── logistics/      # Bản đồ điều phối chuyến xe, theo dõi GPS thời gian thực
│       │   │   ├── procurement/    # Danh sách Yêu cầu mua hàng nháp (PR) & PO
│       │   │   ├── quality/        # Bảng kiểm tra chất lượng & xem chứng chỉ CO/CQ
│       │   │   └── settings/       # Cấu hình danh mục Master Data, phân quyền tài khoản
│       │   └── portal/             # Cổng tự phục vụ dành cho Khách hàng & Nhà cung cấp
│       ├── components/             # Reusable UI Components
│       │   ├── ui/                 # Thư viện giao diện nguyên tử (Button, Modal, Table...)
│       │   ├── canvas/             # PDF Viewer tương tác 2 chiều, vẽ Hotspots/Bounding Boxes
│       │   ├── map/                # Mapbox GL JS / Leaflet bản đồ giám sát xe
│       │   └── shared/             # Sidebar, Header, Breadcrumbs, Metric Stat Cards
│       ├── hooks/                  # Custom React Hooks (useSocket, useDualUom, useHotspots)
│       ├── lib/                    # Axios Client, format tiền tệ, chuyển đổi đơn vị
│       └── stores/                 # Quản lý trạng thái giao diện (Zustand / Jotai)
│
├── ai-service/                     # AI VISION & TOÁN TỐI ƯU (Python 3.11+ / FastAPI)
│   ├── requirements.txt            # fastapi, uvicorn, opencv-python, google-generativeai, ortools
│   ├── Dockerfile
│   ├── .env.example
│   ├── main.py                     # Điểm khởi động FastAPI Service (Cổng 8000)
│   └── app/
│       ├── api/                    # RESTful Endpoints bóc tách bản vẽ & tối ưu tuyến
│       ├── vision/                 # Tiền xử lý ảnh (OpenCV Deskew, Adaptive Thresholding)
│       │   └── roi_cropper.py      # Cắt thông minh Khung tên (Title Block) & Bảng kê BOM
│       ├── parsers/                # Trích xuất dữ liệu có cấu trúc với Google Gemini 1.5
│       ├── matching/               # Thuật toán Fuzzy SKU Matching (Levenshtein + pg_trgm)
│       └── optimization/           # Thuật toán Google OR-Tools tối ưu xe VRP & xếp phôi Nesting
│
├── mobile/                         # APP DI ĐỘNG TÀI XẾ & PDA KHO (Flutter 3.x / Dart)
│   ├── pubspec.yaml
│   ├── lib/
│   │   ├── main.dart               # Điểm khởi chạy ứng dụng di động
│   │   ├── core/                   # Cấu hình Offline-first (Isar DB/SQLite), Network Dio
│   │   ├── features/
│   │   │   ├── driver/             # Nhận đơn giao, GPS chạy nền, Chụp ảnh & Ký nhận POD
│   │   │   └── warehouse_pda/      # Quét mã Barcode/QR Inbound, Nhặt hàng Outbound
│   │   └── shared/                 # Nút bấm to bản (High Contrast), cảnh báo âm thanh
│
└── infrastructure/                 # HẠ TẦNG DEVOPS & TRIỂN KHAI
    ├── docker/
    │   ├── postgres/init.sql       # Script kích hoạt pg_trgm & TimescaleDB
    │   ├── minio/setup.sh          # Tạo tự động buckets (drawings, pod-photos, documents)
    │   └── nginx/default.conf      # Reverse Proxy định tuyến API Gateway
    └── k8s/                        # File cấu hình Kubernetes (Deployments, Services, Ingress)
```

---

## 9. HƯỚNG DẪN KHỞI CHẠY DỰ ÁN TỪNG BƯỚC (LOCAL DEVELOPMENT QUICKSTART)

### 9.1. Yêu cầu môi trường chuẩn bị trước (Prerequisites):
* **Node.js:** Phiên bản `v20.x LTS` hoặc mới hơn.
* **Docker & Docker Compose:** Đã cài đặt và đang chạy Docker Desktop trên máy.
* **Python:** Phiên bản `3.11+` (nếu chạy trực tiếp AI Vision Service).
* **Git:** Quản lý mã nguồn.

### 9.2. Ba bước khởi chạy cốt lõi (Standard 3-Step Run):

```bash
# 1. Khởi động Cơ sở dữ liệu & Hạ tầng nền tảng (Docker)
docker-compose up -d

# 2. Khởi động Backend API Server (Terminal 1)
cd backend
npm run start:dev

# 3. Khởi động Frontend Web Control Tower (Terminal 2)
cd frontend
npm run dev
```

> **Gợi ý Khởi động thêm AI Vision & Tối ưu hóa (Terminal 3 - Tùy chọn khi cần test bóc tách bản vẽ):**
> ```bash
> # 4. Khởi động AI Vision Worker (Terminal 3)
> cd ai-service
> pip install -r requirements.txt
> uvicorn main:app --reload --port 8000
> ```

---

### 9.3. Nội dung file cấu hình hạ tầng `docker-compose.yml` chuẩn mẫu:

Tạo file `docker-compose.yml` tại thư mục gốc của dự án:

```yaml
version: '3.8'

services:
  # 1. Cơ sở dữ liệu chính PostgreSQL 16 (Tích hợp pg_trgm)
  postgres:
    image: postgres:16-alpine
    container_name: sago_postgres
    restart: always
    environment:
      POSTGRES_USER: sago_admin
      POSTGRES_PASSWORD: sago_password_2026
      POSTGRES_DB: sago_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./infrastructure/docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U sago_admin -d sago_db"]
      interval: 5s
      timeout: 5s
      retries: 5

  # 2. Bộ nhớ đệm & Hàng đợi xử lý tác vụ ngầm Redis 7
  redis:
    image: redis:7-alpine
    container_name: sago_redis
    restart: always
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  # 3. Kho lưu trữ tệp bản vẽ & ảnh POD MinIO Object Storage
  minio:
    image: minio/minio:latest
    container_name: sago_minio
    restart: always
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minio_admin
      MINIO_ROOT_PASSWORD: minio_password_2026
    ports:
      - "9000:9000"   # API S3 Endpoint
      - "9001:9001"   # Giao diện Web Console
    volumes:
      - minio_data:/data

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

---

### 9.4. Khởi tạo CSDL & Dữ liệu mẫu (Database Migration & Seeding):

Sau khi container PostgreSQL đã khởi chạy thành công ở Bước 1, thực hiện tạo bảng và nạp dữ liệu mẫu ban đầu:

```bash
cd backend

# Chạy tạo toàn bộ cấu trúc bảng từ schema
npx prisma migrate dev --name init

# Nạp dữ liệu mẫu: Danh mục tài khoản Admin/Kỹ sư/Thủ kho, 50 mã SKU vật tư cơ khí mẫu
npm run seed
```

---

### 9.5. Bảng tổng hợp Cổng dịch vụ & URL truy cập trên máy cục bộ (Local Endpoints):

| Dịch vụ (Service) | Địa chỉ truy cập (URL) | Tài khoản / Thông số mặc định |
|---|---|---|
| **Web Control Tower (Frontend)** | `http://localhost:3000` | Giao diện điều phối chính (Dark/Light Mode) |
| **API Server (Backend NestJS)** | `http://localhost:4000` | REST API & WebSocket Server |
| **Tài liệu API tương tác (Swagger UI)**| `http://localhost:4000/api/docs` | Đầy đủ tài liệu Endpoint thử nghiệm trực tiếp |
| **AI Vision & Optimization Service** | `http://localhost:8000/docs` | FastAPI Swagger bóc tách bản vẽ & VRP |
| **MinIO Web Console (Object Storage)** | `http://localhost:9001` | User: `minio_admin` / Pass: `minio_password_2026` |
| **PostgreSQL Database** | `localhost:5432` | DB: `sago_db` / User: `sago_admin` / Port: `5432` |
| **Redis Cache & Queue** | `localhost:6379` | Port: `6379` (Default DB 0) |

---
*Tài liệu này là Kim chỉ nam Kiến trúc, Cấu trúc Mã nguồn và Quy trình Vận hành được ban hành chính thức cho toàn bộ dự án SAGO.*

