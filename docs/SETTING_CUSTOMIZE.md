# ĐẶC TẢ CHI TIẾT FORM LÊN ĐƠN HÀNG & CƠ CHẾ CÀI ĐẶT CÁ NHÂN HÓA DOANH NGHIỆP
## Phân hệ CPQ (Configure, Price, Quote) & Quản lý Đơn hàng Sản xuất - Hệ thống SAGO
*Phiên bản: 2.2 (Bản chuẩn hóa toàn diện: Xử lý Xung đột Ưu tiên, Dual UoM Hao hụt, Draft In-Flight, Hiệu lực Bảng giá & Thống nhất Mã trạng thái)*

---

## MỤC LỤC TỔNG QUAN
1. [TỔNG QUAN KIẾN TRÚC & NGUYÊN TẮC THIẾT KẾ](#1-tổng-quan-kiến-trúc--nguyên-tắc-thiết-kế)
2. [CHUẨN HÓA MÃ TRẠNG THÁI VÒNG ĐỜI ĐƠN HÀNG (STATE LIFECYCLE ENUM)](#2-chuẩn-hóa-mã-trạng-thái-vòng-đời-đơn-hàng)
3. [PHẦN A — ĐẶC TẢ FORM LÊN ĐƠN HÀNG (SALES / CPQ WORKSPACE)](#phần-a--đặc-tả-form-lên-đơn-hàng)
   - [A1. Thông tin chung đơn hàng](#a1-thông-tin-đơn-hàng)
   - [A2. Danh sách sản phẩm đặt hàng (Phân loại SKU có sẵn vs Đặt gia công)](#a2-danh-sách-sản-phẩm-đặt-hàng)
   - [A3. Thông số kỹ thuật & Bản vẽ chi tiết (Tích hợp Đơn vị tính kép Dual UoM)](#a3-thông-số-kỹ-thuật-của-từng-sản-phẩm)
   - [A4. Bảng dự toán vật tư & Gia công động (Tách Chi phí Setup & Cơ chế Hao hụt Dual UoM)](#a4-bảng-dự-toán-vật-tư-và-gia-công)
   - [A5. Tổng hợp chi phí, Phân định Markup/Margin & Xác định giá bán](#a5-tổng-hợp-chi-phí-và-xác-định-giá-bán)
   - [A6. Kế hoạch thanh toán & Đặt cọc](#a6-thanh-toán)
   - [A7. Điều phối & Thông tin giao hàng](#a7-giao-hàng)
   - [A8. Quản lý tài liệu, Phê duyệt & Thao tác cuối form](#a8-tài-liệu-và-xác-nhận)
4. [PHẦN B — CÀI ĐẶT CÁ NHÂN HÓA DOANH NGHIỆP (ADMIN CONFIGURATION ENGINE)](#phần-b--cài-đặt-cá-nhân-hóa-doanh-nghiệp)
   - [B1. Tổng thể menu cài đặt doanh nghiệp (12 Module)](#b1-tổng-thể-menu-cài-đặt)
   - [B2. Chi tiết 12 module cấu hình (Bổ sung Ngày hiệu lực Bảng giá)](#b2-chi-tiết-12-mục-cài-đặt)
   - [B3. Cấu hình chuyên sâu: Hạng mục, Cột động & Quy tắc dữ liệu](#b3-đi-sâu-vào-cấu-hình-hạng-mục-cột-và-công-thức)
   - [B4. Động cơ công thức (Formula Engine Sandbox) & Các hàm hỗ trợ](#b4-động-cơ-công-thức-formula-engine-sandbox)
   - [B5. Cơ chế nâng cao: Hiển thị có điều kiện, Giá bậc thang & Duyệt tự động](#b5-các-cài-đặt-nâng-cao-nên-có)
   - [B6. Quy tắc Ưu tiên & Xử lý Xung đột khi nhiều điều kiện cùng đúng](#b6-quy-tắc-ưu-tiên--xử-lý-xung-đột-nhiều-điều-kiện)
   - [B7. Cơ chế Xử lý Đổi mẫu / Đổi công thức giữa chừng (In-Flight Draft Handling)](#b7-xử-lý-đổi-mẫu--đổi-công-thức-giữa-chừng)
   - [B8. Ma trận Cố định (Core) vs Cá nhân hóa (Customizable)](#b8-những-gì-nên-cố-định-và-những-gì-nên-cá-nhân-hóa)
   - [B9. Thiết kế CSDL Hybrid (PostgreSQL Relational + JSONB Snapshot)](#b9-cấu-trúc-dữ-liệu-chuẩn-hóa)
   - [B10. Luồng kế thừa tự động sang Kho (WMS) & Xưởng sản xuất (MES)](#b10-luồng-kế-thừa-tự-động-sang-kho-wms--sản-xuất-mes)
5. [TỔNG KẾT NGUYÊN TẮC TRIỂN KHAI VÀNG](#5-tổng-kết-nguyên-tắc-triển-khai-vàng)

---

## 1. TỔNG QUAN KIẾN TRÚC & NGUYÊN TẮC THIẾT KẾ

Để đáp ứng linh hoạt cho nhiều ngành sản xuất phụ trợ, gia công cơ khí, nhôm kính, kết cấu thép, bao bì, nội thất... hệ thống phân tách rõ:
1. **Form lên đơn hàng (Bề mặt thao tác):** Nhân viên kinh doanh (Sales) hoặc Kỹ sư định mức nhìn thấy gì, nhập gì, hệ thống tự động tính toán gì.
2. **Cài đặt cá nhân hóa (Bề mặt quản trị - Admin Engine):** Quản trị viên cấu hình những gì để quyết định cách form vận hành mà không cần lập trình lại hệ thống (Zero-code / Low-code configuration).

### 🎯 Nguyên tắc kiến trúc vàng:
> **"Giữ vững bất biến cấu trúc lõi của Đơn hàng (Core Order Lifecycle), nhưng cho phép cá nhân hóa 100% phần nghiệp vụ định mức sản xuất, công đoạn gia công và thuật toán tính giá."**

---

## 2. CHUẨN HÓA MÃ TRẠNG THÁI VÒNG ĐỜI ĐƠN HÀNG

Nhằm khắc phục triệt để sự không đồng nhất tên gọi giữa Sitemap (`DRAFT`, `CONFIRMED`...), Kiến trúc (`ASSIGNED`, `IN_TRANSIT`...) và Setting, hệ thống SAGO quy định một **Bộ mã trạng thái duy nhất (Single Source of Truth Enum)** dùng chung cho toàn bộ Backend CSDL, API và Giao diện:

| Mã Enum (Database / API) | Tên hiển thị UI (Tiếng Việt) | Màu sắc Badge | Định nghĩa ngữ nghĩa & Điều kiện kích hoạt |
|---|---|:---:|---|
| `DRAFT` | **Bản nháp** | Ghi xám `#94A3B8` | Đang nhập dở dữ liệu, chưa xác nhận. Không giữ kho, không xuất MO. |
| `PENDING_REVIEW` | **Chờ duyệt** | Vàng `#F59E0B` | Đã gửi duyệt giá / Chờ Kỹ sư bóc tách định mức BOM hoặc duyệt Margin thấp. |
| `CONFIRMED` | **Đã xác nhận** | Xanh dương `#3B82F6` | Quản lý đã duyệt đơn và khách đã nộp cọc. Khóa snapshot giá bất biến. |
| `STOCK_CHECKING` | **Đang kiểm tra kho** | Tím `#8B5CF6` | Hệ thống tự kiểm tra tồn: Đủ $\rightarrow$ Khóa giữ kho; Thiếu $\rightarrow$ Sinh PR mua hàng. |
| `IN_PRODUCTION` | **Đang sản xuất** | Cam `#F97316` | Lệnh sản xuất (MO) đã phát hành, thợ xưởng đang thao tác trên chuyền. |
| `PRODUCED` | **Đã xong xưởng (QC đạt)**| Xanh lá `#10B981` | Hoàn thành gia công, nghiệm thu OQC đạt chuẩn, nhập kho thành phẩm. |
| `STAGED_FOR_DELIVERY` | **Chờ xuất giao** | Cyan `#06B6D4` | Đã tạo Pick-list, đóng gói xong, sẵn sàng xếp lên xe vận chuyển. |
| `IN_TRANSIT` | **Đang giao hàng** | Xanh chàm `#6366F1` | Xe đã xuất bến, tài xế đang di chuyển trên đường (GPS bật). |
| `DELIVERED` | **Đã giao (Có POD)** | Emerald `#059669` | Khách đã nhận đủ hàng, chụp ảnh bằng chứng POD và ký điện tử. |
| `DELIVERY_FAILED` | **Giao thất bại** | Đỏ cam `#EF4444` | Giao không thành công (Khách vắng mặt / Sai hẹn / Lỗi hàng). Nhập kho tạm & xếp chuyến giao lại. |
| `COMPLETED` | **Hoàn tất đơn** | Xanh đậm `#1E3A8A` | Kế toán đối soát xong 100% công nợ, COD và cước vận chuyển. |
| `CANCELLED` | **Đã hủy đơn** | Đỏ hồng `#F43F5E` | Đơn bị hủy do khách đổi ý hoặc vi phạm công nợ. Giải phóng hàng giữ kho. |

---

# PHẦN A — ĐẶC TẢ FORM LÊN ĐƠN HÀNG

Form lên đơn hàng được bố cục tối ưu theo **8 khu vực tuần tự**, mô phỏng chính xác luồng tư duy và hành vi của nhân viên thương mại.

```mermaid
flowchart TD
    A1["A1. Thông tin chung đơn hàng"] --> A2["A2. Danh sách sản phẩm"]
    A2 --> A3["A3. Thông số kỹ thuật & Bản vẽ (Dual UoM)"]
    A3 --> A4["A4. Bảng dự toán chi phí động (Setup + Phôi liệu)"]
    A4 --> A5["A5. Tổng hợp giá thành, Markup/Margin & Giá bán"]
    A5 --> A6["A6. Điều khoản thanh toán & Đặt cọc"]
    A6 --> A7["A7. Giao hàng & Vận chuyển"]
    A7 --> A8["A8. Duyệt, Ký số & Xuất chứng từ"]
    
    A4 -.->|"Kế thừa khi Chốt đơn"| MES["Phát hành BOM & Lệnh sản xuất MO"]
    A4 -.->|"Kế thừa khi Chốt đơn"| WMS["Khóa giữ tồn kho & Sinh PR Mua hàng"]
```

---

### A1. Thông tin đơn hàng
Khu vực đầu tiên xác lập ngữ cảnh pháp lý và khách hàng của đơn hàng.

| Trường dữ liệu | Kiểu nhập | Cách xử lý & Quy tắc nghiệp vụ |
|---|---|---|
| **Mã đơn hàng** | Tự sinh | Theo quy tắc đánh số cấu hình tại B2 (ví dụ: `SO-202610-0012`). Không cho sửa tay. |
| **Loại đơn hàng** | Dropdown | `Sản xuất mới` / `Gia công theo bản vẽ` / `Bán thương mại có sẵn`. Quyết định các bước tiếp theo. |
| **Khách hàng** | Tìm kiếm, chọn | Lấy từ CRM Hub. Hiển thị nhanh cảnh báo dư nợ, hạn mức công nợ và xếp hạng tín dụng. |
| **Người liên hệ** | Dropdown | Tự động lọc danh sách đầu mối liên hệ thuộc khách hàng đã chọn. |
| **Mã PO khách hàng** | Text | Nhập mã PO của khách hoặc AI tự bóc tách khi đính kèm file PO. |
| **Ngày đặt hàng** | Date | Mặc định ngày hiện tại ($T$), cho phép chọn lại nếu tạo đơn bù. |
| **Ngày giao yêu cầu** | Date | Người dùng nhập. Hệ thống cảnh báo đỏ nếu ngày giao nhỏ hơn thời gian chu kỳ sản xuất tối thiểu (Lead-time). |
| **Nhân viên kinh doanh**| Dropdown | Mặc định tài khoản người tạo đơn. Quản lý có thể chọn gán cho nhân viên khác. |
| **Dự án / Công trình** | Dropdown / Text | Phục vụ gom đơn theo dự án lớn (Project-based ERP). |
| **Độ ưu tiên** | Dropdown | `Thường` / `Cao` / `Hỏa tốc (Khẩn)`. Đơn khẩn sẽ được đẩy lên đầu lịch sản xuất xưởng. |
| **Ghi chú đơn hàng** | Textarea | Ghi chú yêu cầu đặc biệt của khách hàng. |

> [!IMPORTANT]
> **Quy tắc kiểm soát trạng thái:** Không bao giờ cho phép người dùng chọn tay trạng thái phê duyệt (`PENDING_REVIEW`, `CONFIRMED`) hay trạng thái xưởng (`IN_PRODUCTION`). Toàn bộ trạng thái do máy trạng thái nghiệp vụ (State Machine) tự động điều chuyển sau khi người có thẩm quyền ký số hoặc thợ xưởng quét mã QR.

---

### A2. Danh sách sản phẩm đặt hàng
Một đơn hàng có thể chứa nhiều sản phẩm với mô hình tính giá khác nhau.

| Cột | Chức năng & Xử lý |
|---|---|
| **STT** | Tự động tăng (1, 2, 3...). Cho phép kéo thả chuột để đổi thứ tự dòng. |
| **Loại sản phẩm** | Badge: `Sản phẩm có sẵn (Catalog)` hoặc `Gia công theo yêu cầu (Custom MTO)`. |
| **Mã sản phẩm** | Chọn từ danh mục SKU chuẩn hoặc sinh mã sản phẩm đặt gia công mới (`CUSTOM-xxx`). |
| **Tên sản phẩm** | Tự động điền theo mã SKU hoặc nhập tay tên chi tiết cần gia công. |
| **Mô tả / Quy cách** | Tóm tắt kích thước chính, mác vật liệu, xử lý bề mặt. |
| **Đơn vị thương mại**| Bộ / Cái / Mét / Tấm / Khung... (Đơn vị tính xuất hóa đơn cho khách). |
| **Số lượng đặt** | Số dương (> 0). |
| **Đơn giá bán** | Tự lấy theo Bảng giá niêm yết (hàng sẵn) HOẶC tự động nhảy từ **Bảng dự toán A4** (hàng gia công). |
| **Chiết khấu dòng** | Nhập % hoặc số tiền cụ thể. Ràng buộc theo hạn mức chiết khấu tối đa của Sales. |
| **Thành tiền** | Tự động tính: $\text{Số lượng} \times \text{Đơn giá} \times (1 - \text{Chiết khấu}\%)$. |
| **Ngày giao theo dòng**| Mặc định theo ngày giao đơn hàng, nhưng cho phép chọn riêng nếu giao từng phần. |
| **Thao tác nhanh** | `[Chi tiết Kỹ thuật]` / `[Bảng Dự toán]` / `[Nhân bản (Clone)]` / `[Xóa dòng]`. |

> [!TIP]
> **Giải pháp UX giảm tải nhập liệu (Anti-Cognitive Overload):**
> * **Nút "Nhân bản (Clone)":** Nếu đơn hàng có 10 sản phẩm cấu tạo gần giống nhau, Sales bấm nhân bản từ dòng 1 sang dòng 2 và chỉ cần sửa lại kích thước, toàn bộ cây dự toán chi phí tự động kế thừa và tính lại!
> * **Nút "Gửi Kỹ thuật báo giá (Request Engineering CPQ)":** Cho phép Sales nhập quy cách sơ bộ rồi bấm chuyển giao việc sang Kỹ sư định mức điền dự toán chuyên sâu, sau đó hệ thống tự thông báo cho Sales khi đã tính xong giá.

---

### A3. Thông số kỹ thuật của từng sản phẩm
Được mở dưới dạng **Side Drawer trượt từ phải sang** hoặc **Modal chuyên sâu** khi bấm nút `[Chi tiết Kỹ thuật]`.

#### 1. Dữ liệu bản vẽ & Nhận diện:
* **Mã bản vẽ:** Ví dụ: `BV-ALU-089` (hỗ trợ đọc mã bản vẽ từ AI Drawing Analyzer).
* **Phiên bản (Revision):** Ví dụ: `Rev.02` (quản lý lịch sử thay đổi bản vẽ thiết kế).
* **Tệp bản vẽ đính kèm:** Hỗ trợ xem trực tiếp các định dạng `.PDF`, `.DWG`, `.DXF`, `.STEP`.
* **Vật liệu chính:** Ví dụ: Nhôm 6063-T5, Thép tấm SS400, Inox SUS304...

#### 2. Kích thước hình học & Đơn vị tính kép (Dual UoM Engine):
* **Chiều dài ($L$):** Ví dụ: $2.000\text{ mm}$.
* **Chiều rộng ($W$):** Ví dụ: $500\text{ mm}$.
* **Chiều cao / Bản rộng ($H$):** Ví dụ: $30\text{ mm}$.
* **Độ dày ($T$):** Ví dụ: $2.0\text{ mm}$.
* **Tỷ trọng vật liệu ($\rho$):** Nhôm $= 2.7\text{ g/cm}^3$; Thép $= 7.85\text{ g/cm}^3$; Inox $= 7.93\text{ g/cm}^3$.
* **Trọng lượng tính toán lý thuyết:** Tự động tính làm căn cứ tính giá vật tư:
  $$\text{Khối lượng 1 SP (Kg)} = \frac{L \times W \times T \times \rho}{1.000.000}$$

#### 3. Yêu cầu công nghệ & Hoàn thiện:
* **Màu sắc & Xử lý bề mặt:** Sơn tĩnh điện màu đen mờ, Anodize tự nhiên, Mạ kẽm nhúng nóng...
* **Dung sai gia công:** Tiêu chuẩn $\pm 0.2\text{ mm}$ hoặc theo tiêu chuẩn riêng của bản vẽ.
* **Yêu cầu kiểm tra chất lượng (QC):** Kiểm tra 100% kích thước then chốt, thử nghiệm phun sương muối 72h.
* **Ghi chú kỹ thuật:** Text tự do cho thợ xưởng.

---

### A4. Bảng dự toán vật tư và gia công (Cost Estimation Engine)
Đây là trái tim tính toán giá trị của đơn hàng gia công. Bố cục gồm nhiều **Accordion (Bảng co giãn)** đại diện cho từng nhóm chi phí.

```
┌────────────────────────────────────────────────────────────────────────┐
│ BẢNG DỰ TOÁN CHI PHÍ: Khung nhôm định hình A - SL: 100 Khung           │
├────────────────────────────────────────────────────────────────────────┤
│ [▼] Nhóm I: Dự trù vật tư chính (Nhôm 6063)               45.200.000 ₫ │
│ [▼] Nhóm II: Chi phí Gia công & Chế tạo (Cắt, Uốn, Đột)   12.500.000 ₫ │
│ [▼] Nhóm III: Xử lý bề mặt (Sơn tĩnh điện)                 8.400.000 ₫ │
│ [▼] Nhóm IV: Phụ kiện & Vật tư phụ (Ốc vít, Ron cao su)    3.200.000 ₫ │
│ [▼] Nhóm V: Nhân công lắp ráp & Kiểm định                  4.000.000 ₫ │
│ [▼] Nhóm VI: Chi phí gia công Thuê ngoài (Outsource)       2.500.000 ₫ │
├────────────────────────────────────────────────────────────────────────┤
│ TỔNG GIÁ THÀNH SẢN XUẤT DỰ TOÁN (COGS):                   75.800.000 ₫ │
│ Giá thành trên 1 đơn vị:                                     758.000 ₫ │
└────────────────────────────────────────────────────────────────────────┘
```

#### Chi tiết các bảng hạng mục, Công thức & Cơ chế Hao hụt Dual UoM:

#### Nhóm 1: Dự trù phôi nguyên vật liệu chính (Quy tắc Hao hụt Dual UoM Chuẩn xác)
> [!IMPORTANT]
> **Quy tắc vàng về Hao hụt Đơn vị tính kép (Dual UoM Waste Rule):**
> *Hao hụt luôn được nhân trực tiếp vào Đơn vị kỹ thuật tiêu hao gốc (Base UoM - Mét dài hoặc $m^2$) trước khi quy đổi ra Đơn vị thương mại (Cây/Tấm) hoặc Khối lượng tính giá ($Kg$).*

* **Trường hợp A: Vật tư thanh dài / Nhôm định hình (ĐVT gốc: Mét, ĐVT kho: Cây 6m)**
  * Khách đặt $100$ khung, mỗi khung cần $2.0m$. Nhu cầu tịnh $= 100 \times 2.0 = 200m$.
  * Tỷ lệ hao hụt cắt đầu mẩu $= 5\%$.
  * Tổng chiều dài cần phôi $= 200 \times (1 + 0.05) = 210m$.
  * Quy đổi số cây nguyên: $\lceil 210 \div 6 \rceil = 35\text{ cây 6m}$.
  * Thành tiền phôi $= 210m \times \text{Đơn giá/m}$ (hoặc $35\text{ cây} \times \text{Đơn giá/cây}$).

* **Trường hợp B: Vật tư tấm kim loại / Thép tấm (ĐVT gốc: $m^2$, ĐVT tính giá: $Kg$)**
  * Khách đặt 50 tấm $500\text{mm} \times 800\text{mm}$, độ dày $10\text{mm}$.
  * Diện tích tịnh $= 50 \times (0.5 \times 0.8) = 20m^2$.
  * Hao hụt do đường cắt laser và biên bavia $= 12\%$.
  * Diện tích thép cần $= 20 \times (1 + 0.12) = 22.4m^2$.
  * Quy đổi ra Khối lượng ($Kg$):
    $$\text{Khối lượng phôi (Kg)} = 22.4m^2 \times 10\text{mm} \times 7.85\text{ (tỷ trọng)} = 1.758,4\text{ Kg}$$
  * Thành tiền phôi $= 1.758,4\text{ Kg} \times \text{Đơn giá thép/Kg}$.

#### 📊 Bảng đối chiếu Số liệu Kiểm thử Mẫu cho Lập trình viên (Dev Unit Test Cases):

| Thông số đầu vào & Bước tính | Test Case 1: Nhôm định hình (Thanh dài $\rightarrow$ Cây 6m) | Test Case 2: Thép tấm SS400 (Kích thước $\rightarrow$ Kg) |
|---|---|---|
| **Số lượng đặt hàng ($Q$)** | 100 khung | 50 tấm |
| **Quy cách hình học** | Cần cắt đoạn dài $2.0\text{ m}$ / Khung | Dài $500\text{ mm} \times$ Rộng $800\text{ mm} \times$ Dày $10\text{ mm}$ |
| **Tỷ trọng vật liệu ($\rho$)**| $2.7\text{ g/cm}^3$ | $7.85\text{ g/cm}^3$ |
| **Nhu cầu tịnh lý thuyết** | $100 \times 2.0 = 200\text{ mét dài}$ | $50 \times (0.5 \times 0.8) = 20\text{ m}^2$ |
| **Tỷ lệ hao hụt ($\%$)** | $5\%$ (cắt đầu mẩu cữ máy) | $12\%$ (đường cắt laser và bavia viền) |
| **Nhu cầu gộp cả hao hụt** | $200 \times (1 + 0.05) = \mathbf{210\text{ m}}$ | $20 \times (1 + 0.12) = \mathbf{22.4\text{ m}^2}$ |
| **Quy đổi Đơn vị kép** | $\lceil 210\text{ m} \div 6\text{ m} \rceil = \mathbf{35\text{ cây 6m}}$ | $22.4\text{ m}^2 \times 10\text{ mm} \times 7.85 = \mathbf{1.758,4\text{ Kg}}$ |
| **Đơn giá phôi niêm yết** | $150.000\text{ đ/m}$ (tương đương $900.000\text{ đ/cây}$) | $22.000\text{ đ/Kg}$ |
| **Thành tiền phôi chuẩn** | $210\text{ m} \times 150.000\text{ đ} = \mathbf{31.500.000\text{ đ}}$ | $1.758,4\text{ Kg} \times 22.000\text{ đ} = \mathbf{38.684.800\text{ đ}}$ |

#### Nhóm 2: Gia công chế tạo (Phân định Chi phí Setup cố định vs Chi phí gia công đơn chiếc)
* **Các cột:** Công đoạn | Loại máy | Đơn giá Setup cố định / Lô ($đ$) | Số lần thao tác trên 1 SP | Đơn giá mỗi thao tác ($đ$) | Thành tiền.
* **Công thức chuẩn:**
  $$\text{Chi phí công đoạn} = \text{Phí Setup Lô} + \left(\text{Số lượng SP} \times \text{Số thao tác/SP} \times \text{Đơn giá thao tác}\right)$$
  *Ví dụ:* Uốn 100 khung nhôm. Phí setup cữ uốn $= 200.000đ$. Mỗi khung uốn 4 lần $\times 2.000đ/lần = 8.000đ/SP$. Tổng tiền uốn $= 200.000 + (100 \times 8.000) = 1.000.000đ$.

#### Nhóm 3: Xử lý bề mặt & Hoàn thiện (Sơn tĩnh điện / Mạ / Anode)
* **Các cột:** Diện tích bề mặt ($m^2$/SP) | Loại sơn/mạ | Tổng diện tích cả lô | Đơn giá hoàn thiện ($đ/m^2$) | Phí tối thiểu (Minimum Batch Charge) | Thành tiền.
* **Công thức chuẩn:**
  $$\text{Thành tiền} = \max\left(\text{Số lượng} \times \text{Diện tích/SP} \times \text{Đơn giá/m}^2, \text{ Phí tối thiểu}\right)$$

#### Nhóm 4: Phụ kiện & Vật tư phụ (BOM cấp 2)
* **Các cột:** Mã phụ kiện (Bu-lông, đai ốc, gioăng cao su, ke góc) | Định mức / SP | ĐVT | Đơn giá | Thành tiền.
* **Công thức:** $\text{Số lượng SP} \times \text{Định mức} \times \text{Đơn giá}$.

#### Nhóm 5: Nhân công trực tiếp & Đóng gói
* **Các cột:** Vị trí công việc | Thời gian chuẩn ($Giờ$/SP) | Đơn giá nhân công ($đ/Giờ$) | Chi phí đóng gói bảo vệ | Thành tiền.

#### Nhóm 6: Dịch vụ thuê ngoài (Gia công vệ tinh / Thầu phụ)
* **Các cột:** Nhà thầu phụ | Hạng mục thuê ngoài | Đơn vị tính | Khối lượng giao ngoài | Đơn giá thầu | Chi phí vận chuyển vệ tinh | Thành tiền.

---

### A5. Tổng hợp chi phí và xác định giá bán
Khu vực tổng hợp toàn bộ các dòng chi phí của A4 để người có thẩm quyền quyết định giá chào thầu/báo giá.

| Chỉ số | Cách tính toán | Ý nghĩa quản trị |
|---|---|---|
| **Tổng chi phí trực tiếp (Direct Cost)** | $\sum (\text{Vật tư} + \text{Gia công} + \text{Sơn} + \text{Phụ kiện} + \text{Nhân công} + \text{Thuê ngoài})$ | Chi phí biến đổi phát sinh thực tế để làm ra lô hàng. |
| **Chi phí chung & Quản lý (Overhead %)**| $\text{Chi phí trực tiếp} \times \text{Tỷ lệ chi phí chung \%}$ (Cấu hình mặc định $5\% - 10\%$) | Bù đắp khấu hao máy móc, điện nước, nhà xưởng, văn phòng. |
| **TỔNG GIÁ THÀNH DỰ TOÁN (COGS)** | $\text{Chi phí trực tiếp} + \text{Chi phí chung}$ | **Giá sàn bất biến.** Không được phép bán thấp hơn giá này trừ khi có Tổng Giám đốc duyệt. |
| **Tùy chọn mô hình lợi nhuận** | Chọn: `Tính theo Markup trên giá vốn` HOẶC `Tính theo Margin trên doanh thu` | Giúp doanh nghiệp nhất quán phương pháp tài chính. |
| **Giá bán đề xuất (Suggested Price)** | *Nếu Markup:* $\text{COGS} \times (1 + \text{Markup}\%)$<br>*Nếu Margin:* $\frac{\text{COGS}}{1 - \text{Margin}\%}$ | Giá phần mềm tự gợi ý dựa trên chính sách biên lợi nhuận chuẩn. |
| **Giá bán chốt (Final Price)** | Nhập tay theo thẩm quyền đàm phán của Sales/Trưởng phòng | Mức giá thực tế ký với khách. Hệ thống tự so sánh với giá đề xuất để cảnh báo mức độ lệch. |
| **Biên lợi nhuận gộp thực tế** | $\frac{\text{Giá bán chốt} - \text{COGS}}{\text{Giá bán chốt}} \times 100\%$ | Badge trực quan: Xanh nếu $\ge 20\%$, Vàng nếu $15\% - 19\%$, Đỏ cảnh báo nếu $< 15\%$. |
| **Chiết khấu thương mại tổng đơn** | Nhập số tiền hoặc $\%$ giảm thêm cho toàn bộ hợp đồng | Phân bổ tỷ lệ vào từng dòng sản phẩm. |
| **Thuế GTGT (VAT)** | Dropdown: $0\% / 5\% / 8\% / 10\% / \text{Không chịu thuế}$ | Tự tính tiền thuế VAT. |
| **TỔNG GIÁ TRỊ THANH TOÁN** | $(\text{Doanh thu sau chiết khấu}) + \text{Tiền thuế VAT}$ | Tổng số tiền khách hàng có nghĩa vụ thanh toán trên hóa đơn. |

---

### A6. Thanh toán
Thiết lập kế hoạch dòng tiền và điều kiện bảo đảm trước khi đưa đơn vào sản xuất.

* **Hình thức thanh toán:** Chuyển khoản ngân hàng / Tiền mặt / Thư tín dụng (L/C) / Bảo lãnh ngân hàng.
* **Mẫu điều khoản thanh toán (Templates):** Chọn nhanh các mẫu phổ biến:
  * `Đặt cọc 30% - Thanh toán 70% trước khi giao hàng`.
  * `Đặt cọc 50% - Thanh toán 50% sau khi nghiệm thu giao nhận`.
  * `Gối đầu công nợ 30 ngày (Dành cho khách hàng thân thiết có hạn mức)`.
* **Tỷ lệ đặt cọc (%):** Hệ thống tự động tính ra **Số tiền cọc bắt buộc**.
* **Hạn chót đặt cọc:** Ngày hết hạn nộp cọc. Nếu quá ngày, đơn hàng tự động khóa không chuyển xưởng.
* **Bảng các đợt thanh toán kế tiếp (Milestones):**
  * Đợt 1: Đặt cọc xác nhận đơn (30%) - Đến hạn: Ngày ký hợp đồng.
  * Đợt 2: Nghiệm thu tại xưởng trước khi sơn (40%) - Đến hạn: Khi sản xuất đạt công đoạn tương ứng.
  * Đợt 3: Thanh toán phần còn lại trước khi xuất hàng (30%) - Đến hạn: Trước khi xe rời kho.
* **Tài khoản thụ hưởng:** Chọn danh sách tài khoản ngân hàng pháp nhân của công ty (kèm mã QR VietQR động để khách quét thanh toán tức thì).

---

### A7. Giao hàng
Phục vụ phân hệ TMS (Điều phối vận tải) và tính chi phí logistics vào đơn hàng.

* **Người nhận hàng:** Họ tên, số điện thoại người đại diện nhận hàng tại chân công trình/kho khách.
* **Địa chỉ giao hàng & Tọa độ:** Nhập địa chỉ chi tiết, tích hợp định vị Google Maps để lấy tọa độ $(Lat, Long)$ phục vụ thuật toán tối ưu hóa cung đường giao hàng của SAGO TMS.
* **Ngày giao hàng cam kết (SLA Delivery Date):** Hệ thống kiểm tra với lịch tải xưởng để đảm bảo không bị quá tải.
* **Phương thức vận chuyển:** Đội xe nội bộ SAGO / Khách tự điều xe đến bốc / Đơn vị chuyển phát bên thứ ba (3PL).
* **Phí vận chuyển dự toán:** Số tiền cước xe.
* **Bên chịu phí vận chuyển:** `Công ty chịu (FOB/FAS)` hoặc `Khách hàng thanh toán (CIF/CFR)`.
* **Chính sách giao hàng:** Cho phép giao nhiều đợt (Partial delivery) hay Bắt buộc giao đủ 100% (Full order only).
* **Quy cách đóng gói & bốc xếp:** Cần xe cẩu tự hành, xe hạ bửng hay nhân công bốc vác tại điểm giao.

---

### A8. Tài liệu và xác nhận
Khu vực chốt hồ sơ pháp lý và điều chuyển trạng thái đơn hàng.

#### 1. Hồ sơ đính kèm:
* Bản chụp PO / Hợp đồng thương mại đã ký của khách.
* File bản vẽ chi tiết được duyệt (Approved Drawings).
* Mẫu màu, chứng chỉ xuất xứ nguyên vật liệu (CO/CQ) nếu có yêu cầu.

#### 2. Nhóm nút tác vụ điều hướng (Action Buttons):
* **💾 Lưu nháp (Save as Draft):** Lưu trữ tạm thời dữ liệu đang nhập dở, trạng thái `DRAFT`. *Tuyệt đối không sinh phiếu kho và không phát hành lệnh sản xuất.*
* **👁️ Xem trước chứng từ (Preview SO):** Xem trước bản in Báo giá hoặc Đơn đặt hàng định dạng PDF chuẩn nhận diện thương hiệu.
* **📤 Gửi duyệt (Submit for Approval):** Chuyển trạng thái sang `PENDING_REVIEW` để kích hoạt luồng phê duyệt tự động.
* **✅ Xác nhận đơn (Confirm Order):** Dành cho cấp quản lý có thẩm quyền. Chuyển trạng thái sang `CONFIRMED`, kích hoạt tự động luồng khóa giữ tồn kho và chuyển thông tin sang xưởng sản xuất.
* **📄 Xuất PDF / Ký số điện tử:** Tạo file PDF đơn hàng có tích hợp chữ ký số HSM/SmartCA để gửi email/Zalo ZNS cho khách hàng.

---

# PHẦN B — CÀI ĐẶT CÁ NHÂN HÓA DOANH NGHIỆP

Bao gồm **12 module cấu hình** trong mục Cài đặt hệ thống, cho phép Admin tùy biến toàn bộ logic vận hành của Form lên đơn hàng.

```mermaid
graph TD
    subgraph "Nhóm I: Cấu hình Chung"
        M1["1. Thông tin doanh nghiệp"]
        M2["2. Quy tắc đơn hàng"]
        M3["3. Trạng thái & Quy trình"]
    end
    
    subgraph "Nhóm II: Sản xuất & Tính giá (CORE ENGINE)"
        M4["4. Mẫu hạng mục dự toán"]
        M5["5. Cấu hình cột dữ liệu"]
        M6["6. Động cơ công thức (Sandbox)"]
        M7["7. Danh mục & Bảng đơn giá (Kèm Hạn hiệu lực)"]
        M8["8. Chính sách giá bán & Lợi nhuận"]
    end
    
    subgraph "Nhóm III: Vận hành & Hệ thống"
        M9["9. Thanh toán & Giao hàng"]
        M10["10. Phân quyền & Phê duyệt"]
        M11["11. Mẫu chứng từ in ấn"]
        M12["12. Trường mở rộng tùy chỉnh"]
    end
```

---

### B1. Tổng thể menu cài đặt
Cây menu quản trị được phân nhóm khoa học:
* **Cấu hình chung:** Thông tin pháp nhân, Quy tắc sinh mã chứng từ, Máy trạng thái vòng đời.
* **Cấu hình sản xuất & Tính giá:** Quản lý mẫu dự toán chuyên ngành, Cấu hình thuộc tính cột, Động cơ công thức toán học, Bảng giá phôi & đơn giá gia công, Chính sách chiết khấu & trần lợi nhuận.
* **Cấu hình vận hành:** Điều khoản công nợ & vận tải, Ma trận phân quyền đa tầng, Trình thiết kế mẫu in PDF/Excel, Quản lý trường dữ liệu tùy biến.

---

### B2. Chi tiết 12 mục cài đặt

| Mã | Tên module cấu hình | Phạm vi và năng lực Admin được thiết lập |
|---|---|---|
| **01** | **Thông tin doanh nghiệp** | Logo chuẩn vector, Tên pháp nhân công ty, Mã số thuế, Địa chỉ trụ sở, Chi nhánh nhà xưởng, Danh sách tài khoản ngân hàng thụ hưởng kèm QR. |
| **02** | **Quy tắc đơn hàng** | Định dạng tiền tố mã SO (`SO-{YYYY}{MM}-{0000}`), Cho phép bán hàng âm hay không, Có bắt buộc tạo Báo giá trước khi lên đơn hay không, Cho phép chỉnh sửa đơn hàng sau khi duyệt không. |
| **03** | **Trạng thái & Quy trình** | Khai báo các bước trong vòng đời đơn hàng, điều kiện kích hoạt chuyển trạng thái (ví dụ: Bắt buộc xác nhận tiền cọc vào tài khoản mới cho phép chuyển từ `CONFIRMED` sang `IN_PRODUCTION`). |
| **04** | **Mẫu hạng mục dự toán** | Tạo mới/xóa/sắp xếp các nhóm chi phí trong bảng A4. Cho phép cấu hình các mẫu chuyên biệt theo ngành: Mẫu gia công nhôm định hình, Mẫu kết cấu thép hàn, Mẫu cắt laser chi tiết tấm... |
| **05** | **Cấu hình cột dữ liệu** | Với từng bảng chi phí, Admin được quyền thêm bớt cột, đặt tên hiển thị, chọn kiểu dữ liệu (Số, Chữ, Tiền tệ, Danh mục, Công thức), đặt giá trị mặc định, ẩn/hiện cột. |
| **06** | **Công thức tính toán** | Trình soạn thảo công thức tính: Công thức từng ô, công thức thành tiền từng dòng, công thức tổng nhóm, công thức tính hao hụt, công thức tính chi phí Setup lô. |
| **07** | **Danh mục & Bảng đơn giá**| Quản lý bảng giá nguyên vật liệu gốc (Thép tấm, nhôm thỏi, sơn...), bảng giá công đoạn gia công. **Bổ sung quản lý Ngày bắt đầu hiệu lực (effectiveDate) & Ngày hết hạn (expirationDate)**. Phân biệt bảng giá theo nhóm khách hàng hoặc bậc số lượng. |
| **08** | **Chính sách giá bán** | Lựa chọn phương pháp mặc định: Markup hay Margin, biên lợi nhuận sàn tối thiểu, hạn mức chiết khấu tối đa cho phép Sales tự quyết định, nguyên tắc làm tròn tiền tệ. |
| **09** | **Thanh toán & Giao hàng**| Cài đặt các gói tỷ lệ cọc mẫu ($30/70, 50/50, 100\%$), số ngày cho phép nợ tối đa theo từng phân hạng đại lý, định mức cước phí xe tải nội bộ theo số km. |
| **10** | **Phân quyền & Phê duyệt** | Ma trận thẩm quyền: Ai được quyền xem giá vốn (COGS), ai được sửa giá bán thấp hơn giá sàn, ai được duyệt đơn giá trị lớn, điều kiện kích hoạt duyệt vượt cấp. |
| **11** | **Mẫu chứng từ (Template)**| Tùy biến mẫu in Đơn đặt hàng, Phiếu báo giá, Phiếu xuất kho, Lệnh sản xuất. Tích hợp kéo thả trường dữ liệu, cấu hình ẩn chi phí nội bộ khi gửi bản in cho khách hàng. |
| **12** | **Trường tùy chỉnh (Custom)**| Tự định nghĩa các trường dữ liệu bổ sung ngoài các trường mặc định của hệ thống mà không cần sửa code (cho Đơn hàng, Khách hàng, Sản phẩm, Thông số kỹ thuật). |

---

### B3. Đi sâu vào cấu hình hạng mục, cột và công thức
Hệ thống sử dụng **mô hình phân cấp 4 tầng (4-Tier Hierarchy Engine)**:

```
[Mẫu dự toán: Gia công kết cấu kim loại tấm]
  └── [Hạng mục: I. Dự trù phôi thép tấm]
        ├── [Cột 1: Mã vật tư] (Kiểu: Lookup Kho)
        ├── [Cột 2: Chiều dài (mm)] (Kiểu: Number)
        ├── [Cột 3: Chiều rộng (mm)] (Kiểu: Number)
        ├── [Cột 4: Độ dày (mm)] (Kiểu: Number)
        ├── [Cột 5: Khối lượng (Kg)] (Kiểu: Formula = L * W * T * 7.85 / 1000000)
        ├── [Cột 6: Đơn giá/Kg] (Kiểu: Lookup Bảng giá)
        └── [Cột 7: Thành tiền] (Kiểu: Formula = Cột 5 * Cột 6)
```

#### Thuộc tính chi tiết của một Cột cấu hình (Column Schema Definition):
* **Technical Key (Mã kỹ thuật):** Tên định danh biến viết liền không dấu, dùng trong biểu thức công thức (ví dụ: `cut_length`, `plate_weight`, `unit_cost`).
* **Display Label (Tên hiển thị):** Tiêu đề cột người dùng nhìn thấy trên giao diện (ví dụ: `Chiều dài cắt (m)`, `Khối lượng phôi (Kg)`).
* **Data Type (Kiểu dữ liệu):** `Text` | `Number` | `Currency (Tiền)` | `Formula (Công thức)` | `Catalog Selector (Chọn từ danh mục)` | `Boolean (Đúng/Sai)`.
* **UoM (Đơn vị tính):** $mm, m, kg, m^2, c\hat{a}y, t\hat{a}m, gi\grave{o}...$
* **Validation Rule (Quy tắc kiểm tra dữ liệu):** Min, Max, Regex, Bắt buộc nhập (Is Required).
* **Editable Permission (Quyền chỉnh sửa):** Cho phép mọi người sửa / Chỉ Admin sửa / Tự động tính cấm sửa.

---

### B4. Động cơ công thức (Formula Engine Sandbox)

Hệ thống tích hợp một công cụ phân tích biểu thức toán học độc lập (AST Expression Parser như `mathjs`), vận hành trong môi trường Sandbox biệt lập để ngăn ngừa rủi ro bảo mật:

#### Danh mục các nhóm hàm được hỗ trợ:

```
┌─────────────────┬────────────────────────────────────────────────────────┐
│ Nhóm hàm        │ Cú pháp & Ví dụ thực tế                                │
├─────────────────┼────────────────────────────────────────────────────────┤
│ 1. Số học cơ bản│ quantity * unit_price                                  │
│ 2. Hao hụt      │ length * qty * (1 + waste_percent / 100)               │
│ 3. Setup lô     │ fixed_setup_cost + (qty * ops_per_unit * op_price)     │
│ 4. Logic IF-ELSE│ IF(order_qty >= 500, price * 0.90, price)              │
│ 5. Chặn Max/Min │ MAX(calculated_cost, minimum_charge)                   │
│ 6. Làm tròn     │ ROUND(amount, -3)  // Làm tròn đến nghìn đồng          │
│ 7. Tổng dòng    │ SUM(line_totals)                                       │
│ 8. Tổng nhóm    │ SUM_GROUP("MATERIALS")                                 │
│ 9. Dò bảng giá  │ LOOKUP_PRICE(material_id, quantity, customer_tier)     │
│ 10. Trọng lượng │ (length * width * thickness * density) / 1000000       │
└─────────────────┴────────────────────────────────────────────────────────┘
```

> [!CAUTION]
> **Các giới hạn an toàn bắt buộc của Formula Sandbox:**
> * Không cho phép gọi bất kỳ hàm thực thi mã nào (`eval`, `Function`, `import`, `require`).
> * Kiểm tra và chặn triệt để vòng lặp phụ thuộc tròn (Circular Dependency Check: Cột A phụ thuộc Cột B, Cột B phụ thuộc Cột A).
> * Kiểm tra tính tương thích của Đơn vị tính (Dimension check).

---

### B5. Các cài đặt nâng cao nên có

#### 5.1. Hiển thị hạng mục có điều kiện (Conditional Visibility)
Không bắt buộc đơn hàng nào cũng phải hiển thị toàn bộ 6 nhóm bảng con. Admin cấu hình quy tắc ẩn hiện tự động:
* Nếu dòng sản phẩm có chọn cờ `Có uốn định hình = TRUE` $\rightarrow$ Tự động mở bảng **Gia công uốn**.
* Nếu dòng sản phẩm chọn bề mặt là `Sơn tĩnh điện` $\rightarrow$ Tự động mở bảng **Xử lý bề mặt**.
* Nếu là sản phẩm thương mại có sẵn trong kho $\rightarrow$ Tự động ẩn toàn bộ bảng dự toán sản xuất.

#### 5.2. Bảng đơn giá theo điều kiện (Tiered & Stepped Pricing)
Hỗ trợ 2 phương pháp tính giá bậc thang khi gia công số lượng lớn:
* **Chiết khấu phẳng theo bậc (Flat Tier):** Cắt dưới 100 nhát giá 5.000đ/nhát; Cắt từ 100 nhát trở lên giá 4.000đ/nhát cho toàn bộ số nhát cắt.
* **Chiết khấu lũy tiến từng phần (Stepped Tier - Tương tự biểu giá điện):** 100 nhát đầu tiên tính giá 5.000đ/nhát; từ nhát thứ 101 trở đi tính giá 4.000đ/nhát.

---

### B6. Quy tắc Ưu tiên & Xử lý Xung đột nhiều điều kiện

Khi một đơn hàng đồng thời thỏa mãn nhiều điều kiện về giá, chiết khấu và phê duyệt, hệ thống áp dụng **Thứ tự thực thi ưu tiên (Execution Precedence Matrix)** rõ ràng:

#### 1. Quy tắc Ưu tiên Định giá & Chiết khấu (Pricing Precedence):
1. **Ưu tiên 1 (Cao nhất): Bảng giá Hợp đồng Khách hàng (Customer Contract Price List):** Nếu khách hàng có ký thỏa thuận giá riêng, hệ thống tự động áp dụng bảng giá này và bỏ qua bảng giá niêm yết chuẩn.
2. **Ưu tiên 2: Chiết khấu theo Bậc số lượng (Volume Tier Discount):** Tự động áp dụng theo chính sách số lượng lớn.
3. **Ưu tiên 3: Chiết khấu tay của Sales (Manual Sales Discount):** Sales chỉ được nhập chiết khấu thêm trong phạm vi hạn mức quy định của vai trò (ví dụ: Sales tối đa $5\%$, Trưởng phòng tối đa $10\%$).
4. **Ưu tiên 4 (Quy tắc bất biến): Kiểm tra Giá sàn sản xuất (COGS Floor Check):** Giá bán sau chiết khấu **tuyệt đối không được thấp hơn Giá thành COGS**. Nếu thấp hơn, hệ thống chặn lưu đơn thông thường và bắt buộc kích hoạt luồng phê duyệt đặc biệt.

#### 2. Quy tắc Ưu tiên Luồng Phê duyệt (Approval Hierarchy Precedence):
* Áp dụng nguyên tắc **"Cấp duyệt cao nhất bao hàm" (Highest Authority Absorbs)** kết hợp **Duyệt tuần tự liên phòng ban**:
  * Nếu một đơn hàng vừa có giá trị lớn (> 100 triệu - Cần Tổng Giám đốc (CEO) duyệt) vừa có Biên lợi nhuận thấp ($Margin < 15\%$ - Cần Giám đốc Tài chính CFO duyệt), đơn hàng sẽ được chuyển duyệt theo thứ tự:
    $$\text{Trưởng phòng Kinh doanh} \longrightarrow \text{CFO (Duyệt Margin thấp)} \longrightarrow \text{Tổng Giám đốc (CEO) (Duyệt Giá trị đơn)}$$
  * **Cơ chế khi cấp có thẩm quyền Từ chối duyệt (Rejection Policy):**
    * Đơn hàng lập tức được điều chuyển trạng thái quay về **`DRAFT`** kèm biên bản ghi rõ lý do từ chối (Audit Comment).
    * Tại trạng thái `DRAFT`, đơn hàng được **mở khóa hoàn toàn (Unlocked)** để nhân viên kinh doanh điều chỉnh lại các thông số (tăng giá bán, giảm chiết khấu, đàm phán lại khối lượng) nhằm gửi duyệt lại.
    * Đơn hàng bị từ chối **tuyệt đối không được phép khóa giữ kho**: Hệ thống lập tức giải phóng toàn bộ số lượng giữ kho dự kiến (nếu trước đó có giữ thử), đưa số tồn khả dụng trở lại cho các đơn khác kinh doanh.

```mermaid
flowchart TD
    Start["Sales bấm 'Gửi duyệt' (PENDING_REVIEW)"] --> Check1{"Giá trị đơn hàng?"}
    
    Check1 -->|Dưới 20 triệu| A1["Nhân viên tự xác nhận đơn"]
    Check1 -->|20 đến 100 triệu| A2["Trưởng phòng Kinh doanh duyệt"]
    Check1 -->|Trên 100 triệu| A3["Tổng Giám đốc (CEO) duyệt"]
    
    A1 --> Check2{"Biên lợi nhuận Margin < 15%?"}
    A2 --> Check2
    A3 --> Check2
    
    Check2 -->|Đúng| B1["Bắt buộc thêm chữ ký Giám đốc Tài chính (CFO)"]
    Check2 -->|Sai| Check3{"Chiết khấu vượt hạn mức Sales?"}
    
    Check3 -->|Đúng| B2["Yêu cầu Giám đốc Kinh doanh duyệt Override"]
    Check3 -->|Sai| End["Phê duyệt thành công -> Chuyển CONFIRMED"]
```

---

### B7. Xử lý Đổi mẫu / Đổi công thức giữa chừng (In-Flight Draft Handling)

Nhằm đảm bảo tính minh bạch và tránh xung đột khi Admin cập nhật Master Data trong lúc nhân viên đang thao tác:

1. **Đơn hàng từ trạng thái `CONFIRMED` trở đi:**
   * **Bảo vệ tuyệt đối:** Giữ nguyên 100% bản chụp Snapshot (công thức, đơn giá vật tư, tỷ lệ hao hụt tại thời điểm duyệt). Việc Admin sửa bảng giá hay công thức sau đó hoàn toàn không làm thay đổi các đơn đã chốt.
2. **Đơn hàng đang ở trạng thái `DRAFT` (Bản nháp đang nhập dở):**
   * Khi Admin ban hành công thức hoặc mẫu dự toán mới, hệ thống gắn cờ cảnh báo màu vàng tại đầu form:
     > ⚠️ *“Hệ thống đã cập nhật công thức tính giá mới (v2.2). Bản nháp này đang sử dụng phiên bản cũ (v2.1).”*
   * **Cung cấp 2 lựa chọn rõ ràng cho Sales:**
     * **Lựa chọn 1: Bấm nút "Cập nhật theo công thức mới":** Hệ thống tự động tính toán lại toàn bộ đơn giá và thành tiền theo quy tắc mới nhất.
     * **Lựa chọn 2: Giữ nguyên phiên bản lúc tạo nháp:** Cho phép Sales tiếp tục gửi duyệt theo phiên bản cũ nếu đã gửi báo giá sơ bộ cho khách, hệ thống sẽ lưu vết `formula_version_id = v2.1`.

---

### B8. Những gì nên cố định và những gì nên cá nhân hóa?

Để vừa đảm bảo tính toàn vẹn của phần mềm, vừa đáp ứng sự đa dạng của các ngành sản xuất, ranh giới phân định như sau:

| Thành phần hệ thống | Cố định trong mã nguồn phần mềm | Cho phép Doanh nghiệp tự cấu hình |
|---|:---:|:---:|
| **Mã đơn hàng (Order Code)** | Khóa chính ID nội bộ cơ sở dữ liệu | Cấu hình tiền tố, định dạng ngày tháng, số tăng tự động |
| **Khách hàng & Liên hệ** | Bảng liên kết CRM chuẩn | Thêm trường mở rộng (Mã định danh công trình, ngành nghề) |
| **Danh sách dòng hàng** | Cấu trúc quan hệ Cha - Con (Parent-Child) | Ẩn/hiện cột, đổi tên nhãn hiển thị |
| **Số lượng & Đơn vị tính** | Trọng số toán học cơ bản | Danh mục đơn vị tính, tỷ lệ quy đổi Dual UoM |
| **Giá bán & Thành tiền** | Công thức kế toán cơ bản ($\text{SL} \times \text{Đơn giá}$) | Phương thức Markup/Margin, quyền sửa đè đơn giá |
| **Hạng mục dự toán (Sections)**| ❌ Không cố định | Tự do tạo mới, xóa, đổi tên, sắp xếp nhóm chi phí |
| **Công thức chi tiết hạng mục** | ❌ Không cố định | Tự do khai báo biểu thức số học và logic IF-ELSE |
| **Thông số kỹ thuật sản phẩm** | ❌ Không cố định | Tự thêm các trường đo lường chuyên biệt theo ngành |
| **Điều khoản thanh toán** | Logic tính tiền cọc và hạn nợ | Khai báo mẫu đợt thanh toán ($30/70, 50/50...$) |
| **Giao hàng & Logistics** | Khóa tích hợp phân hệ TMS | Tùy chọn bên chịu phí, địa điểm giao nhận |
| **Vòng đời trạng thái đơn** | Bộ mã Enum chuẩn (`DRAFT`, `CONFIRMED`...) | Tên nhãn hiển thị và điều kiện chuyển trạng thái |
| **Phân quyền & Duyệt** | Động cơ RBAC bảo mật | Cấu hình các ngưỡng giá trị và cấp duyệt duyệt đơn |
| **Mẫu chứng từ PDF/Excel** | Bộ sinh tài liệu (PDF Renderer) | Trình bày logo, màu sắc, ẩn hiện dòng chi phí nội bộ |

---

### B9. Cấu trúc dữ liệu chuẩn hóa (PostgreSQL / Prisma Schema)

Để đạt hiệu năng truy vấn cao nhất, hỗ trợ quản lý hạn hiệu lực bảng giá và snapshot bất biến:

```prisma
// 0. Bộ mã Trạng thái Vòng đời Đơn hàng Chuẩn hóa (Single Source of Truth)
enum OrderStatus {
  DRAFT
  PENDING_REVIEW
  CONFIRMED
  STOCK_CHECKING
  IN_PRODUCTION
  PRODUCED
  STAGED_FOR_DELIVERY
  IN_TRANSIT
  DELIVERED
  DELIVERY_FAILED
  COMPLETED
  CANCELLED
}

// 1. Quản lý Đơn hàng cốt lõi
model SalesOrder {
  id              String             @id @default(uuid())
  orderNumber     String             @unique // Mã SO tự sinh: SO-202610-0012
  customerId      String
  orderType       String             // STANDARD, CUSTOM_FABRICATION
  status          OrderStatus        @default(DRAFT)
  totalAmount     Decimal            @db.Decimal(15, 2)
  depositRequired Decimal            @db.Decimal(15, 2)
  depositPaid     Decimal            @default(0) @db.Decimal(15, 2)
  items           SalesOrderItem[]
  customFields    Json?              // Dữ liệu các trường tùy chỉnh
  createdAt       DateTime           @default(now())
  updatedAt       DateTime           @updatedAt
}

// 2. Dòng sản phẩm đặt hàng
model SalesOrderItem {
  id              String             @id @default(uuid())
  salesOrderId    String
  salesOrder      SalesOrder         @relation(fields: [salesOrderId], references: [id])
  productId       String?            // Null nếu là hàng gia công mới
  productName     String
  orderQty        Decimal            @db.Decimal(12, 3)
  uom             String             // Đơn vị thương mại (Mét, Tấm, Khung)
  unitPrice       Decimal            @db.Decimal(15, 2)
  lineTotal       Decimal            @db.Decimal(15, 2)
  
  // Dữ liệu kỹ thuật & dự toán
  technicalSpecs  Json?              // Lưu: Chiều dài, rộng, dày, mác thép, tỷ trọng...
  costEstimate    CostEstimate?
}

// 3. Bản chụp Dự toán chi phí (Immutability Snapshot)
model CostEstimate {
  id              String             @id @default(uuid())
  orderItemId     String             @unique
  orderItem       SalesOrderItem     @relation(fields: [orderItemId], references: [id])
  templateId      String?
  formulaVersion  String             @default("v2.2")
  totalCost       Decimal            @db.Decimal(15, 2) // Giá thành COGS
  markupPercent   Decimal?           @db.Decimal(5, 2)
  suggestedPrice  Decimal            @db.Decimal(15, 2)
  
  // TOÀN BỘ DỮ LIỆU TÍNH TOÁN ĐỘNG ĐƯỢC LƯU TRỌN VẸN TẠI ĐÂY
  breakdownData   Json               // Lưu toàn bộ cây: Nhóm vật tư, Phí setup lô, Đơn giá lúc duyệt
  isLocked        Boolean            @default(false)    // Khóa snapshot khi chuyển sang CONFIRMED
}

// 4. Bảng giá có Hạn hiệu lực (Price List with Validity Period)
model PriceList {
  id              String             @id @default(uuid())
  companyId       String
  name            String             // Ví dụ: Bảng giá thép tấm Q4/2026
  customerTier    String?            // RETAIL, WHOLESALE, VIP_CONTRACT
  effectiveDate   DateTime           // Ngày bắt đầu có hiệu lực
  expirationDate  DateTime           // Ngày hết hạn hiệu lực
  isActive        Boolean            @default(true)
  items           PriceListItem[]
}

model PriceListItem {
  id              String             @id @default(uuid())
  priceListId     String
  priceList       PriceList          @relation(fields: [priceListId], references: [id])
  itemId          String             // Mã vật tư hoặc mã công đoạn gia công
  unitPrice       Decimal            @db.Decimal(15, 2)
  minQuantity     Decimal            @default(0) @db.Decimal(12, 3) // Ngưỡng áp dụng bậc giá
}
```

---

### B10. Luồng kế thừa tự động sang Kho (WMS) & Xưởng sản xuất (MES)

Khi đơn hàng được cấp quản lý duyệt chuyển sang trạng thái `CONFIRMED`:

```mermaid
sequenceDiagram
    autonumber
    actor Sales as Nhân viên Kinh doanh
    participant OMS as Phân hệ Đơn hàng (OMS / CPQ)
    participant WMS as Quản lý Kho thông minh (WMS)
    participant SRM as Mua hàng & NCC (SRM)
    participant MES as Sản xuất xưởng (MES)

    Sales->>OMS: Bấm "Xác nhận đơn hàng" (CONFIRMED)
    OMS->>OMS: Khóa bản chụp Snapshot giá & Đánh dấu isLocked = TRUE
    
    par Luồng Vật tư & Kho
        OMS->>WMS: Chuyển sang STOCK_CHECKING kiểm tra tồn phôi liệu A4
        alt Đủ 100% tồn kho
            WMS-->>OMS: Khóa giữ kho thành công (Reserved Stock)
        else Thiếu nguyên vật liệu
            WMS-->>SRM: Tự động sinh Yêu cầu mua hàng nháp (PR)
            SRM-->>OMS: Gắn mã PR theo dõi tiến độ mua vật tư
        end
    and Luồng Sản xuất xưởng
        OMS->>MES: Chuyển công đoạn A4 thành Routing công nghệ
        MES->>MES: Phát hành Lệnh sản xuất (MO) -> Chuyển IN_PRODUCTION
        MES-->>Sales: Cập nhật mã MO vào Tab Tiến độ đơn hàng
    end
```

1. **Đối soát & Khóa giữ kho (Inventory Reservation):** Toàn bộ các dòng vật tư trong bảng A4 tự động kiểm tra với tồn kho thực tế. Nếu đủ, hệ thống tự động khóa giữ (`reserved_quantity`), ngăn không cho đơn khác bán mất.
2. **Kích hoạt Mua hàng tự động (Auto-PR Creation):** Nếu vật tư thiếu, hệ thống tự động tính khối lượng cần mua bù (đã bao gồm tỷ lệ hao hụt) và gửi phiếu Yêu cầu mua hàng nháp (**PR - Purchase Requisition**) sang Phân hệ Thu mua.
3. **Phát hành Lệnh sản xuất xưởng (MO Creation):** Các công đoạn gia công (Cắt, Uốn, Sơn...) tự động chuyển thành **Công đoạn gia công trên xưởng (Work Order Operations)**, sẵn sàng để thợ máy quét mã nhận việc trên màn hình Tablet Phân xưởng.

---

## 5. TỔNG KẾT NGUYÊN TẮC TRIỂN KHAI VÀNG

Đối với phân hệ Đơn hàng & CPQ của nền tảng **SAGO**, hãy luôn tuân thủ 3 trụ cột:
1. **Lấy Người dùng làm trung tâm:** Sales không phải kế toán hay kỹ sư lập trình. Giao diện phải hỗ trợ nhân bản nhanh, chọn template thông minh và tự động tính toán tức thì.
2. **Kỷ luật tài chính nghiêm ngặt:** Phân biệt rạch ròi Markup và Margin; luôn bảo vệ Giá sàn sản xuất (COGS) trước các chính sách giảm giá.
3. **Liên kết luồng dữ liệu khép kín:** Một số liệu nhập ở khâu Báo giá dự toán phải trở thành định mức cho Kho kiểm tra và là quy trình công nghệ cho Thợ xưởng sản xuất, xóa bỏ hoàn toàn việc nhập liệu lại dữ liệu thủ công.
