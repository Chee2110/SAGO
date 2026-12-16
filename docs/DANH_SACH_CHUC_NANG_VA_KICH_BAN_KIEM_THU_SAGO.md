# DANH SÁCH VIỆC PHẢI LÀM KHI KIỂM THỬ HỆ THỐNG SAGO (KÈM LINK KIỂM THỬ TRỰC TIẾP)

- **Dự án**: Nền tảng Số hóa Chuỗi cung ứng và Điều phối Vận hành Doanh nghiệp (**SAGO**)
- **Nhóm thực hiện**: Đinh Thị Huệ Chi & Lê Đình Tuấn
- **Hướng dẫn sử dụng**: Bấm trực tiếp vào các đường link `http://localhost:3001/...` ở từng mục bên dưới và đánh dấu `[x]` sau khi đã kiểm tra xong từng việc.

---

## 1. KIỂM THỬ TRUNG TÂM ĐIỀU HÀNH & SA BÀN 3D 9 PHÒNG BAN

### 1.1. Sa bàn 3D 9 Phòng ban
- **Link kiểm thử**: [http://localhost:3001](http://localhost:3001)
- **Các việc phải làm & kiểm tra**:
  - [ ] Mở trang chủ, kiểm tra sa bàn 3D hiển thị đầy đủ 9 phòng ban (*1. Kinh doanh, 2. Kỹ thuật, 3. Giám đốc, 4. Mua hàng, 5. Kho & Vật tư, 6. Phòng Sản xuất, 7. Nhà máy Sản xuất, 8. Kho Xuất hàng, 9. Kế toán*).
  - [ ] Kiểm tra trên biển tên mỗi phòng ban có hiển thị tên Trưởng phòng phụ trách (`TP:`) và số lượng việc mới phát sinh (`+1`, `+2`).
  - [ ] Bấm vào một tòa nhà phòng ban bất kỳ để kiểm tra bảng thông tin chi tiết của phòng ban đó hiện ra bên cạnh.
  - [ ] Bấm chọn một mã đơn hàng đang chạy để kiểm tra đường dẫn sáng đèn nối qua các phòng ban mà đơn hàng đang đi qua.
  - [ ] Bật chế độ tùy chỉnh mô hình 3D, thử đổi hình dáng tòa nhà trong kho 45 mẫu 3D và kiểm tra lưu lại bố cục.

### 1.2. Bảng chỉ số Điều hành Tổng quan & Định vị Đội xe
- **Link kiểm thử**: [http://localhost:3001/dashboard](http://localhost:3001/dashboard)
- **Các việc phải làm & kiểm tra**:
  - [ ] Kiểm tra các thẻ chỉ số tổng quan (Doanh thu, Số đơn hàng đang chạy, Tỷ lệ giao đúng hẹn, Hiệu suất nhà máy).
  - [ ] Kiểm tra bản đồ vệ tinh định vị đội xe hiển thị đúng vị trí các xe đang giao hàng.
  - [ ] Kiểm tra danh sách cảnh báo điểm nghẽn (đơn chờ duyệt giá, mặt hàng sắp hết tồn kho).

### 1.3. Chi tiết 9 Phòng ban, Trợ lý Điều hành & Trò chuyện Nội bộ
- **Link kiểm thử Chi tiết Phòng ban**: [http://localhost:3001/departments](http://localhost:3001/departments)
- **Link kiểm thử Trợ lý Thông minh**: [http://localhost:3001/copilot](http://localhost:3001/copilot)
- **Link kiểm thử Truyền thông Nội bộ**: [http://localhost:3001/chat](http://localhost:3001/chat)
- **Các việc phải làm & kiểm tra**:
  - [ ] Mở `/departments`, kiểm tra danh sách nhân sự, khối lượng công việc và tiến độ xử lý của từng phòng ban.
  - [ ] Mở `/copilot`, nhập thử câu hỏi tra cứu nhanh tình hình đơn hàng/tồn kho và kiểm tra câu trả lời của hệ thống.
  - [ ] Mở `/chat`, gửi thử một tin nhắn trao đổi công việc gắn kèm mã đơn hàng giữa các phòng ban.

---

## 2. KIỂM THỬ DANH MỤC HÀNG HÓA, THÀNH PHẨM & NGUYÊN VẬT TƯ (2 ĐƠN VỊ TÍNH)

### 2.1. Trang Danh mục Hàng hóa & Sản phẩm
- **Link kiểm thử**: [http://localhost:3001/products](http://localhost:3001/products)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Lọc theo nhóm hàng hóa**: Bấm lần lượt 4 nút phân nhóm (*Tất cả Hàng hóa*, *Thành phẩm Gia công*, *Nguyên vật liệu Chính*, *Phụ kiện & Vật tư phụ*) để kiểm tra danh sách lọc đúng từng loại.
  - [ ] **Trường hợp 2 — Tìm kiếm theo tên gọi trên bản vẽ**: Gõ vào ô tìm kiếm từ khóa `"Tôn tấm đen 10mm"` hoặc `"Bản mã 250x250"` để kiểm tra hệ thống tìm ra đúng mã hàng chuẩn (`TP-SS400-T10` hoặc `BM-LASER-250X250`).
  - [ ] **Trường hợp 3 — Tự động tính số Kg khi thêm hàng hóa mới**:
    1. Bấm nút **"Thêm Hàng hóa Mới"**.
    2. Nhập `Chiều dài = 6000`, `Chiều rộng = 1500`, `Độ dày = 10` và chọn chất liệu `Thép (7,85 g/cm³)`.
    3. Kiểm tra ô **"Số Kg trên 1 Đơn vị"** tự động tính ra đúng `706,5 Kg`.
  - [ ] **Trường hợp 4 — Đổi chất liệu tự động đổi số Kg**: Trong form Thêm/Sửa hàng hóa, đổi chất liệu từ *Thép (7,85)* sang *Nhôm (2,70)* hoặc *Inox 304 (7,93)* và kiểm tra số Kg tự động cập nhật lại ngay lập tức.
  - [ ] **Trường hợp 5 — Tự động đổi trạng thái tồn kho**:
    1. Bấm nút sửa (`Chỉnh sửa`) ở một mặt hàng, đặt *Mức tồn tối thiểu = 20*.
    2. Nhập *Số lượng tồn = 50* → Kiểm tra hiện nhãn xanh **"Sẵn sàng giao"** (trên 1 dòng).
    3. Nhập *Số lượng tồn = 15* → Kiểm tra hiện nhãn vàng **"Sắp chạm tồn tối thiểu"** (trên 1 dòng).
    4. Nhập *Số lượng tồn = 0* → Kiểm tra hiện nhãn đỏ **"Cần nhập bổ sung"** (trên 1 dòng).
  - [ ] **Trường hợp 6 — Xem chi tiết, Xuất Excel & In bảng giá**:
    1. Bấm vào một dòng hàng hóa để kiểm tra khung chi tiết bên dưới hiển thị đúng giá vốn, giá bán, tồn khả dụng và từ khóa AI.
    2. Bấm **"Xuất Danh mục Excel/CSV"** để kiểm tra tải file về máy.
    3. Bấm **"In Bảng giá Hàng hóa"** để kiểm tra bản xem trước trang in A4.

### 2.2. Trang Cấu hình Danh mục Hàng hóa Chuẩn & Từ khóa AI
- **Link kiểm thử**: [http://localhost:3001/settings/items](http://localhost:3001/settings/items)
- **Các việc phải làm & kiểm tra**:
  - [ ] Kiểm tra bảng quy đổi 2 đơn vị tính (`1 Tấm = 706,5 kg`, `1 Cây = 128 kg`).
  - [ ] Bấm **"Thêm Vật tư SKU Mới"**, nhập thử từ khóa đồng nghĩa phục vụ AI đọc bản vẽ và lưu lại.

---

## 3. KIỂM THỬ TRỢ LÝ AI ĐỌC BẢN VẼ KỸ THUẬT & BÓC TÁCH VẬT TƯ

### 3.1. Thư viện Bản vẽ & Tải Bản vẽ lên cho AI đọc
- **Link kiểm thử Thư viện Bản vẽ**: [http://localhost:3001/drawings](http://localhost:3001/drawings)
- **Link kiểm thử Tải Bản vẽ cho AI quét**: [http://localhost:3001/drawings/upload](http://localhost:3001/drawings/upload)
- **Link kiểm thử Duyệt & Đối chiếu kết quả AI đọc**: [http://localhost:3001/drawings/review](http://localhost:3001/drawings/review)
- **Link kiểm thử Quản lý Thay đổi Thiết kế**: [http://localhost:3001/drawings/engineering-change](http://localhost:3001/drawings/engineering-change)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Tải bản vẽ PDF/Ảnh chụp lên quét**: Mở `/drawings/upload`, chọn hoặc kéo thả file bản vẽ kỹ thuật vào hệ thống và bấm quét bằng AI.
  - [ ] **Trường hợp 2 — Kiểm tra thông số AI bóc tách**: Mở `/drawings/review`, kiểm tra AI đã tự động đọc ra: *Tên chi tiết, Số lượng, Chiều dài, Chiều rộng, Độ dày, Số lỗ khoan, Số lần chấn* và tự tính ra *Tổng số Kg thép*.
  - [ ] **Trường hợp 3 — Chỉnh sửa thông số sau khi AI đọc**: Thử sửa lại số lượng hoặc độ dày ngay trên bảng kết quả và kiểm tra tổng khối lượng (Kg) cùng giá thành dự toán tự động tính lại.

---

## 4. KIỂM THỬ QUẢN LÝ ĐƠN HÀNG, BÁO GIÁ 4 BƯỚC & CHẶN BÁN LỖ

### 4.1. Danh sách Đơn hàng, Tạo Đơn & Tách/Gộp Đơn
- **Link kiểm thử Danh sách Đơn hàng**: [http://localhost:3001/orders](http://localhost:3001/orders)
- **Link kiểm thử Tạo Đơn & Báo giá**: [http://localhost:3001/orders/create](http://localhost:3001/orders/create)
- **Link kiểm thử Tách & Gộp Đơn hàng**: [http://localhost:3001/orders/split-merge](http://localhost:3001/orders/split-merge)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Kiểm tra 12 trạng thái đơn hàng**: Mở `/orders`, kiểm tra các nhãn trạng thái đơn hàng đều hiển thị 100% bằng tiếng Việt và nằm gọn trên **1 dòng duy nhất** (không xuống dòng).
  - [ ] **Trường hợp 2 — Lập báo giá & Tách chi phí chỉnh máy cho đơn lẻ**: Mở `/orders/create`, thêm 1 mặt hàng gia công số lượng ít, kiểm tra hệ thống tách riêng *Chi phí chỉnh máy ban đầu* để đơn nhỏ không bị lỗ.
  - [ ] **Trường hợp 3 — Chặn bán dưới giá vốn**: Tại `/orders/create`, thử nhập mức giảm giá cao làm giá bán thấp hơn giá vốn chuẩn → Kiểm tra hệ thống cảnh báo đỏ và chặn không cho chốt đơn lỗ.
  - [ ] **Trường hợp 4 — Bảo mật giá vốn khi xuất PDF gửi khách**: Bấm xuất/in báo giá gửi khách hàng → Kiểm tra trên bản in gửi khách **ẩn 100% cột Giá vốn và Tiền lãi nội bộ**.
  - [ ] **Trường hợp 5 — Tách & Gộp đơn hàng**: Mở `/orders/split-merge`, thử chọn 1 đơn hàng lớn để tách thành 2 đợt giao hàng, hoặc chọn 2 đơn hàng nhỏ cùng tuyến để gộp chuyến.

### 4.2. Cấu hình Bảng tính Báo giá (4 Ngành), Công thức & Tháp duyệt giá 3 cấp
- **Link kiểm thử Mẫu Bảng tính 4 Ngành**: [http://localhost:3001/settings/cpq-templates](http://localhost:3001/settings/cpq-templates)
- **Link kiểm thử Trình thiết kế Công thức**: [http://localhost:3001/settings/formula-engine](http://localhost:3001/settings/formula-engine)
- **Link kiểm thử Chính sách Giá & Tháp duyệt 3 cấp**: [http://localhost:3001/settings/pricing-policies](http://localhost:3001/settings/pricing-policies)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Tự thêm cột thông số mới trong 10 giây (Không cần IT)**: Mở `/settings/cpq-templates`, chuyển đổi qua lại giữa 4 mẫu ngành (*Thép, Cắt Laser/CNC, Nhôm kính, Hóa chất*), bấm thêm 1 cột thông số mới (VD: `"Phí mạ kẽm"`) và kiểm tra cột xuất hiện ngay trong bảng.
  - [ ] **Trường hợp 2 — Thử nghiệm công thức tính giá**: Mở `/settings/formula-engine`, thay đổi thử tham số đầu vào và bấm chạy kiểm tra kết quả tính giá.
  - [ ] **Trường hợp 3 — Tháp duyệt giảm giá 3 cấp**: Mở `/settings/pricing-policies`, kiểm tra cấu hình 3 mốc duyệt tự động:
    1. Giảm giá `≤ 3%`: Nhân viên Kinh doanh được tự duyệt.
    2. Giảm giá `3% – 7%`: Yêu cầu Trưởng phòng Kinh doanh duyệt.
    3. Giảm giá `> 7%`: Yêu cầu Giám đốc duyệt.

---

## 5. KIỂM THỬ QUẢN LÝ KHO 2 ĐƠN VỊ, XẾP KỆ & KHO THÉP CẮT DƯ

- **Link kiểm thử Tổng quan Kho**: [http://localhost:3001/inventory](http://localhost:3001/inventory)
- **Link kiểm thử Sổ kho 2 Đơn vị (Tấm/Cây & Kg)**: [http://localhost:3001/inventory/stock](http://localhost:3001/inventory/stock)
- **Link kiểm thử Sơ đồ Xếp kệ**: [http://localhost:3001/inventory/slotting](http://localhost:3001/inventory/slotting)
- **Link kiểm thử Kho Thép Cắt Dư Dùng Lại**: [http://localhost:3001/inventory/off-cuts](http://localhost:3001/inventory/off-cuts)
- **Link kiểm thử Nhập kho & Đối chiếu cân**: [http://localhost:3001/inventory/inbound](http://localhost:3001/inventory/inbound)
- **Link kiểm thử Xuất kho**: [http://localhost:3001/inventory/outbound](http://localhost:3001/inventory/outbound)
- **Link kiểm thử Kiểm kê kho**: [http://localhost:3001/inventory/stocktaking](http://localhost:3001/inventory/stocktaking)
- **Link kiểm thử Thiết bị Cầm tay Quét Mã QR**: [http://localhost:3001/pda/scan](http://localhost:3001/pda/scan)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Kiểm tra tồn kho song song 2 đơn vị**: Mở `/inventory` và `/inventory/stock`, kiểm tra mỗi lô hàng đều hiển thị rõ cả **Số lượng đếm (Tấm/Cây/Cuộn)** và **Khối lượng cân thực tế (Kg)** kèm vị trí ô kệ.
  - [ ] **Trường hợp 2 — Cảnh báo lệch số cân khi nhập kho**: Mở `/inventory/inbound`, thử nhập số Kg cân thực tế bị lệch nhiều so với trọng lượng lý thuyết → Kiểm tra hệ thống bật cảnh báo lệch số cân ngay lập tức.
  - [ ] **Trường hợp 3 — Lưu vết & tái sử dụng thép cắt dư**: Mở `/inventory/off-cuts`, kiểm tra danh sách các mảnh thép còn dư sau khi cắt Laser (kích thước, độ dày, vị trí kệ) và bấm chọn tái sử dụng cho lệnh sản xuất mới.
  - [ ] **Trường hợp 4 — Quét mã QR trên thiết bị cầm tay**: Mở `/pda/scan`, kiểm tra giao diện quét mã vạch/QR dành cho thủ kho thao tác trên điện thoại.

---

## 6. KIỂM THỬ ĐIỀU HÀNH XƯỞNG SẢN XUẤT, MÁY MÓC & KIỂM ĐỊNH CHẤT LƯỢNG

- **Link kiểm thử Điều hành Xưởng Sản xuất**: [http://localhost:3001/manufacturing](http://localhost:3001/manufacturing)
- **Link kiểm thử Sơ đồ Điều độ Máy**: [http://localhost:3001/manufacturing/dispatcher](http://localhost:3001/manufacturing/dispatcher)
- **Link kiểm thử Danh sách Lệnh Sản xuất**: [http://localhost:3001/manufacturing/orders](http://localhost:3001/manufacturing/orders)
- **Link kiểm thử Màn hình Cảm ứng Thợ Xưởng**: [http://localhost:3001/shopfloor/terminal](http://localhost:3001/shopfloor/terminal)
- **Link kiểm thử Bảo trì Máy móc & Khuôn dập**: [http://localhost:3001/maintenance](http://localhost:3001/maintenance)
- **Link kiểm thử Kiểm định Chất lượng**: [http://localhost:3001/quality](http://localhost:3001/quality)
- **Link kiểm thử Chứng chỉ Xuất xưởng (CO/CQ)**: [http://localhost:3001/quality/co-cq](http://localhost:3001/quality/co-cq)
- **Các việc phải làm & kiểm tra**:
  - [ ] Mở `/manufacturing` và `/manufacturing/dispatcher`, kiểm tra tiến độ từng lệnh sản xuất và trạng thái hoạt động của các máy cắt Laser, máy chấn, tổ hàn.
  - [ ] Mở `/shopfloor/terminal`, kiểm tra giao diện chữ to, nút bấm lớn dành cho công nhân dưới xưởng bấm *Nhận lệnh / Bắt đầu gia công / Báo hoàn thành*.
  - [ ] Mở `/quality` và `/quality/co-cq`, kiểm tra quy trình nghiệm thu chất lượng thành phẩm và tra cứu giấy chứng nhận chất lượng thép theo số lô.

---

## 7. KIỂM THỬ ĐỘI XE GIAO HÀNG, CHẶN XẾP NHẦM XE & KÝ NHẬN ĐIỆN TỬ

- **Link kiểm thử Tổng quan Chuyến xe**: [http://localhost:3001/trips](http://localhost:3001/trips)
- **Link kiểm thử Tạo Chuyến xe & Gán xe**: [http://localhost:3001/trips/create](http://localhost:3001/trips/create)
- **Link kiểm thử Bản đồ Theo dõi Đội xe**: [http://localhost:3001/trips/map-tracking](http://localhost:3001/trips/map-tracking)
- **Link kiểm thử Biên bản Ký nhận Điện tử**: [http://localhost:3001/trips/pod](http://localhost:3001/trips/pod)
- **Link kiểm thử Đối soát Cước vận tải**: [http://localhost:3001/trips/reconciliation](http://localhost:3001/trips/reconciliation)
- **Link kiểm thử Danh sách Xe tải**: [http://localhost:3001/fleet/vehicles](http://localhost:3001/fleet/vehicles)
- **Các việc phải làm & kiểm tra**:
  - [ ] **Trường hợp 1 — Tự động chặn xếp nhầm xe thùng ngắn cho đơn hàng dài**: Mở `/trips/create`, chọn đơn hàng có thép cây hoặc nhôm thanh dài `6m`, sau đó thử chọn xe tải thùng ngắn (`4,2m`) → Kiểm tra hệ thống **cảnh báo và chặn không cho xếp nhầm xe**.
  - [ ] **Trường hợp 2 — Theo dõi lộ trình xe trên bản đồ**: Mở `/trips/map-tracking`, kiểm tra vị trí xe, điểm giao hàng và tiến độ chuyến xe.
  - [ ] **Trường hợp 3 — Khách ký nhận & chụp ảnh giao hàng trên điện thoại**: Mở `/trips/pod`, kiểm tra chức năng tải ảnh chụp hàng hóa tại công trình và xác nhận chữ ký điện tử của khách hàng.

---

## 8. KIỂM THỬ KHÁCH HÀNG, MUA HÀNG, TÀI CHÍNH & QUẢN TRỊ HỆ THỐNG

- **Link kiểm thử Hồ sơ Khách hàng**: [http://localhost:3001/crm/customers](http://localhost:3001/crm/customers)
- **Link kiểm thử Danh sách Báo giá**: [http://localhost:3001/crm/quotes](http://localhost:3001/crm/quotes)
- **Link kiểm thử Cổng Đổi trả Hàng lỗi**: [http://localhost:3001/portal/rma](http://localhost:3001/portal/rma)
- **Link kiểm thử Đấu thầu Nhà cung cấp**: [http://localhost:3001/srm/rfq](http://localhost:3001/srm/rfq)
- **Link kiểm thử Mua hàng & Đối chiếu Hóa đơn 3 bên**: [http://localhost:3001/procurement](http://localhost:3001/procurement) và [http://localhost:3001/procurement/ocr-matching](http://localhost:3001/procurement/ocr-matching)
- **Link kiểm thử Tài chính & Công nợ**: [http://localhost:3001/finance](http://localhost:3001/finance)
- **Link kiểm thử Báo cáo Thống kê**: [http://localhost:3001/reports](http://localhost:3001/reports)
- **Link kiểm thử Trung tâm 12 Hạng mục Cài đặt**: [http://localhost:3001/settings](http://localhost:3001/settings)
- **Link kiểm thử Phân quyền & Nhật ký Hệ thống**: [http://localhost:3001/settings/users](http://localhost:3001/settings/users) và [http://localhost:3001/settings/audit-logs](http://localhost:3001/settings/audit-logs)
- **Các việc phải làm & kiểm tra**:
  - [ ] Mở `/crm/customers` và `/crm/quotes`, kiểm tra thông tin công nợ khách hàng và lịch sử báo giá.
  - [ ] Mở `/procurement/ocr-matching`, kiểm tra tính năng đối chiếu tự động 3 chứng từ (*Đơn mua hàng — Phiếu cân nhập kho — Hóa đơn nhà cung cấp*).
  - [ ] Mở `/finance`, kiểm tra bảng dòng tiền thu chi và công nợ phải thu sau khi giao hàng hoàn tất.
  - [ ] Mở `/settings/users` và `/settings/audit-logs`, kiểm tra phân quyền theo phòng ban và lịch sử ghi vết thao tác của nhân viên.
