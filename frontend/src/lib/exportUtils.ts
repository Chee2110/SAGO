'use client';

/**
 * Xuất dữ liệu bảng ra file CSV chuẩn UTF-8 (có BOM) mở trực tiếp bằng Microsoft Excel
 * giữ nguyên 100% tiếng Việt có dấu.
 * Hỗ trợ 2 kiểu gọi:
 * 1) exportToCsv(filename, headers, rows)
 * 2) exportToCsv(filename, arrayOfObjects)
 */
export function exportToCsv(
  filename: string,
  headersOrObjects: string[] | Array<Record<string, string | number | boolean | null | undefined>>,
  rows?: Array<Array<string | number | null | undefined>>,
): void {
  if (typeof window === 'undefined') return;

  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  let finalHeaders: string[] = [];
  let finalRows: Array<Array<string | number | boolean | null | undefined>> = [];

  if (Array.isArray(rows)) {
    finalHeaders = headersOrObjects as string[];
    finalRows = rows;
  } else if (Array.isArray(headersOrObjects) && headersOrObjects.length > 0 && typeof headersOrObjects[0] === 'object' && headersOrObjects[0] !== null) {
    const objList = headersOrObjects as Array<Record<string, string | number | boolean | null | undefined>>;
    finalHeaders = Object.keys(objList[0]);
    finalRows = objList.map((obj) => finalHeaders.map((k) => obj[k]));
  }

  const csvLines = [
    finalHeaders.map(escapeCell).join(','),
    ...finalRows.map((row) => row.map(escapeCell).join(',')),
  ];

  // Thêm BOM \uFEFF để Excel nhận diện đúng bảng mã UTF-8 Tiếng Việt
  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    filename.endsWith('.csv') ? filename : `${filename}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface A4PrintTableConfig {
  title: string;
  subtitle?: string;
  documentCode?: string;
  columns: string[];
  rows: Array<Array<string | number | null | undefined>>;
  footerNote?: string;
}

/**
 * Mở cửa sổ In chứng từ / Báo giá / CO-CQ chuẩn khổ giấy A4 Doanh nghiệp SAGO
 * Hỗ trợ 2 kiểu gọi:
 * 1) printA4Document(title, bodyHtml)
 * 2) printA4Document({ title, subtitle, documentCode, columns, rows })
 */
export function printA4Document(
  titleOrConfig: string | A4PrintTableConfig,
  bodyHtml?: string,
): void {
  if (typeof window === 'undefined') return;

  const printWin = window.open('', '_blank', 'width=960,height=800');
  if (!printWin) {
    window.print();
    return;
  }

  const nowStr = new Date().toLocaleString('vi-VN');
  let title = '';
  let renderedBody = '';

  if (typeof titleOrConfig === 'string') {
    title = titleOrConfig;
    renderedBody = bodyHtml || '';
  } else {
    title = titleOrConfig.title;
    const thHtml = titleOrConfig.columns.map((c) => `<th>${c}</th>`).join('');
    const trHtml = titleOrConfig.rows
      .map(
        (r) =>
          `<tr>${r.map((cell) => `<td>${cell ?? ''}</td>`).join('')}</tr>`,
      )
      .join('');
    renderedBody = `
      ${titleOrConfig.subtitle ? `<p style="text-align:center;color:#475569;margin-top:-8px;margin-bottom:14px;font-weight:600;">${titleOrConfig.subtitle}</p>` : ''}
      ${titleOrConfig.documentCode ? `<p style="text-align:right;font-family:monospace;font-weight:700;color:#2563eb;">Mã chứng từ: ${titleOrConfig.documentCode}</p>` : ''}
      <table>
        <thead><tr>${thHtml}</tr></thead>
        <tbody>${trHtml}</tbody>
      </table>
      ${titleOrConfig.footerNote ? `<p style="font-size:11px;color:#475569;margin-top:10px;">${titleOrConfig.footerNote}</p>` : ''}
    `;
  }

  printWin.document.open();
  printWin.document.write(`
    <!DOCTYPE html>
    <html lang="vi">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; font-family: 'Inter', 'Segoe UI', Arial, sans-serif; }
          body { color: #0f172a; margin: 0; padding: 0; font-size: 12px; line-height: 1.5; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
          .brand { font-size: 16px; font-weight: 800; color: #0f172a; }
          .sub { font-size: 11px; color: #475569; margin-top: 2px; }
          .doc-title { font-size: 18px; font-weight: 800; text-transform: uppercase; text-align: center; margin: 16px 0; color: #1d4ed8; }
          table { width: 100%; border-collapse: collapse; margin: 12px 0; }
          th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; font-size: 11.5px; }
          th { background: #f1f5f9; color: #0f172a; font-weight: 700; text-transform: uppercase; }
          .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 32px; text-align: center; }
          .sig-box { min-height: 90px; }
          .sig-title { font-weight: 700; text-transform: uppercase; font-size: 11px; }
          .sig-note { font-size: 10px; color: #64748b; font-style: italic; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">CÔNG TY CỔ PHẦN KẾT CẤU THÉP &amp; CHUỖI CUNG ỨNG SAGO</div>
            <div class="sub">MST: 0316894210 • Đ/c: Số 18 Đại lộ Độc Lập, KCN VSIP 1, TP. Thuận An, Bình Dương</div>
            <div class="sub">Hệ thống Điều hành ERP/MES/WMS SAGO v2.2 • Xác thực Chữ ký số &amp; QR</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; color: #2563eb;">CHỨNG TỪ ĐIỆN TỬ A4</div>
            <div class="sub">Thời gian in: ${nowStr}</div>
          </div>
        </div>
        <div class="doc-title">${title}</div>
        <div>${renderedBody}</div>
        <div class="signatures">
          <div class="sig-box">
            <div class="sig-title">Người Lập Biểu</div>
            <div class="sig-note">(Ký, ghi rõ họ tên)</div>
          </div>
          <div class="sig-box">
            <div class="sig-title">Trưởng Bộ Phận / Kế Toán</div>
            <div class="sig-note">(Ký kiểm soát nội bộ)</div>
          </div>
          <div class="sig-box">
            <div class="sig-title">Ban Giám Đốc Phê Duyệt</div>
            <div class="sig-note">(Ký số Token / Đóng dấu)</div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
    </html>
  `);
  printWin.document.close();
}

