import os
import json
import pypdf
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv('C:/Users/Admin/Desktop/SAGO/ai-service/.env')
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
model = genai.GenerativeModel('gemini-3.8-flash')

pdf_path = 'C:/Users/Admin/Desktop/New folder/Don_hang_du_an_DA00017 (5).pdf'
reader = pypdf.PdfReader(pdf_path)
full_text = '\n'.join([p.extract_text() for p in reader.pages])

prompt = """Bạn là chuyên gia OCR & Bóc tách đơn đặt hàng PO ngành nhôm kính, kết cấu cơ khí.
Dưới đây là toàn bộ nội dung từ tài liệu khách hàng tải lên:
---
""" + full_text + """
---
Hãy trích xuất thông tin chính xác và trả về JSON duy nhất:
{
    "customerName": "Tên khách hàng / Chủ đầu tư",
    "poNumber": "Mã hợp đồng hoặc mã PO (ví dụ DA00017)",
    "orderDate": "YYYY-MM-DD",
    "expectedDeliveryDate": "YYYY-MM-DD",
    "deliveryAddress": "Địa chỉ giao hàng hoặc địa chỉ dự án",
    "items": [
        {
            "skuMatch": "Mã SKU hoặc mã cửa nếu có",
            "productName": "Tên chi tiết sản phẩm / cửa nhôm",
            "quantity": 1,
            "uom": "Bộ / Cây / Tấm / m2",
            "unitPrice": 1000000,
            "lineTotal": 1000000,
            "priceWarning": false
        }
    ],
    "totalAmount": 768203952
}
Chỉ trả về JSON thuần, không bọc markdown.
"""

response = model.generate_content(prompt)
print("GEMINI SUCCESS:")
print(response.text)
