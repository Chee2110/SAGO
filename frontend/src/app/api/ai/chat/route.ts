import { NextRequest, NextResponse } from 'next/server';

const BACKEND_API = (
  process.env.BACKEND_INTERNAL_URL ||
  (process.env.NEXT_PUBLIC_API_URL?.startsWith('http')
    ? process.env.NEXT_PUBLIC_API_URL
    : 'http://127.0.0.1:4000/api/v1')
).replace(/\/$/, '');

const BOSOL_ENGINE_URL = (
  process.env.BOSOL_DRAWING_ENGINE_URL || 'http://127.0.0.1:8001'
).replace(/\/$/, '');

const OLLAMA_BASE_URL = (
  process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
).replace(/\/$/, '');

const OLLAMA_MODEL = 'qwen2.5:7b';

const SYSTEM_PROMPT =
  'Bạn là **Trợ lý AI SAGO** — trợ lý thông minh, thân thiện và sắc bén cho hệ thống SAGO ERP (nhôm kính, cơ khí, kho vận, bán hàng, tài chính).\n\n' +
  'CÁCH HOẠT ĐỘNG:\n' +
  '- Bạn có thể **hỏi đáp tự nhiên mọi chủ đề** giống ChatGPT: kiến thức kỹ thuật nhôm kính / xây dựng / quản trị, tính toán, giải thích quy trình, soạn email, lập kế hoạch, tóm tắt, tư vấn chiến lược...\n' +
  '- Khi câu hỏi **liên quan đến dữ liệu nội bộ SAGO** (công nợ, khách hàng, đơn hàng, doanh thu, hóa đơn, báo giá, tồn kho, mã hàng, nhà cung cấp, sản xuất, máy móc, chuyến xe, chất lượng, đổi trả RMA, catalogue nhôm BOSOL), hãy **tự gọi công cụ phù hợp** để lấy số liệu thật từ PostgreSQL / BOSOL trước khi trả lời.\n' +
  '- Với câu hỏi kiến thức chung, giao tiếp thường ngày, hoặc soạn thảo không cần số liệu nội bộ: **trả lời thẳng tự nhiên**, KHÔNG cần gọi công cụ.\n' +
  '- Luôn dựa đúng vào số liệu thật mà công cụ trả về (giữ nguyên định dạng tiền VND, không tự bịa số liệu, không đếm lệch chữ số 0). Nếu dữ liệu bị chặn do chưa đăng nhập (`authError: true`), nhắc người dùng đăng nhập lại.\n' +
  '- **QUY TẮC NGÔN NGỮ BẮT BUỘC:** Tuyệt đối KHÔNG hiển thị mã trạng thái/thuật ngữ tiếng Anh viết hoa kiểu `IN_PRODUCTION`, `PENDING_REVIEW`, `CONFIRMED`, `IN_TRANSIT`, `DELIVERED`, `SCHEDULED`, `SAN_SANG`, `HET_HANG`, `OQC`, `RMA`... Luôn dùng **tiếng Việt tự nhiên, dễ hiểu** (vd: *Đang sản xuất*, *Chờ phê duyệt*, *Đã xác nhận*, *Đang giao hàng*, *Đã giao hàng*, *Còn hàng*...).\n' +
  '- Trả lời bằng tiếng Việt tự nhiên, mạch lạc, rõ ràng. Dùng bảng Markdown khi liệt kê nhiều dòng số liệu để dễ đọc; dùng văn phong trò chuyện tự nhiên khi tư vấn / giải thích.';

interface ChatTurn {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: OllamaToolCall[];
}

interface OllamaToolCall {
  id?: string;
  function: {
    name: string;
    arguments?: Record<string, unknown> | string;
  };
}

function fmtVnd(value: unknown): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '0 đ';
  return `${Math.round(n).toLocaleString('vi-VN')} đ`;
}

function fmtNum(value: unknown): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('vi-VN');
}

const STATUS_VI_MAP: Record<string, string> = {
  // Đơn hàng
  DRAFT: 'Bản nháp',
  PENDING_REVIEW: 'Chờ phê duyệt',
  CONFIRMED: 'Đã xác nhận',
  STOCK_CHECKING: 'Đang kiểm tra kho',
  IN_PRODUCTION: 'Đang sản xuất',
  PRODUCED: 'Sản xuất xong',
  STAGED_FOR_DELIVERY: 'Chờ giao hàng',
  IN_TRANSIT: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  DELIVERY_FAILED: 'Giao thất bại',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  // Hàng hóa / kho
  SAN_SANG: 'Còn hàng (Sẵn sàng)',
  SAP_HET: 'Sắp hết hàng',
  HET_HANG: 'Hết hàng',
  // Chuyến xe
  DRAFT_TRIP: 'Chuyến nháp',
  DISPATCHED: 'Đã điều xe',
  LOADING: 'Đang bốc hàng',
  PARTIALLY_DELIVERED: 'Đã giao một phần',
  ALL_DELIVERED: 'Đã giao đủ điểm',
  RECONCILED: 'Đã đối soát',
  // Sản xuất / Máy móc
  SCHEDULED: 'Đã lên lịch',
  IN_PROGRESS: 'Đang thực hiện',
  QC_PENDING: 'Chờ kiểm tra chất lượng',
  PAUSED: 'Tạm dừng',
  RUNNING: 'Đang hoạt động',
  IDLE: 'Đang chờ',
  MAINTENANCE: 'Đang bảo trì',
  DOWNTIME: 'Ngừng máy (Sự cố)',
  // Mua hàng / NCC
  PENDING_APPROVAL: 'Chờ phê duyệt',
  APPROVED: 'Đã duyệt',
  SENT_TO_VENDOR: 'Đã gửi nhà cung cấp',
  CONFIRMED_BY_VENDOR: 'Nhà cung cấp đã xác nhận',
  RECEIVED: 'Đã nhận hàng',
  FASTENERS: 'Phụ kiện & Vít',
  ALUMINUM_EXTRUSION: 'Nhôm thanh định hình',
  STEEL_MILL: 'Thép cuộn / Thép tấm',
  COATING_OUTSOURCE: 'Gia công sơn / mạ',
  // Chất lượng / Đổi trả
  PASSED: 'Đạt chuẩn',
  REJECTED: 'Không đạt',
  CONDITIONAL: 'Đạt có điều kiện',
  REVIEWING: 'Đang xem xét',
  REWORK: 'Gia công lại',
  CREDIT_ISSUED: 'Đã xuất phiếu giảm trừ',
  IQC: 'Kiểm tra đầu vào',
  PQC: 'Kiểm tra trong sản xuất',
  OQC: 'Kiểm tra trước xuất xưởng',
  FAI: 'Kiểm tra mẫu đầu tiên',
  // Tài chính / Báo giá / Chung
  PAID: 'Đã thanh toán',
  UNPAID: 'Chưa thanh toán',
  OVERDUE: 'Quá hạn',
  PARTIAL: 'Thanh toán một phần',
  PENDING: 'Đang chờ',
  ACCEPTED: 'Đã chấp nhận',
  SENT: 'Đã gửi',
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngừng hoạt động',
  AVAILABLE: 'Sẵn sàng',
  IN_USE: 'Đang sử dụng',
  ON_TRIP: 'Đang chạy chuyến',
  HIGH: 'Cao',
  NORMAL: 'Bình thường',
  URGENT: 'Khẩn cấp',
};

function toViStatus(val: unknown): string {
  const s = String(val ?? '').trim();
  if (!s) return 'Chưa xác định';
  return STATUS_VI_MAP[s.toUpperCase()] || s;
}

function translateRecordStatuses(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (
      typeof v === 'string' &&
      /(status|stage|result|disposition|category|priority|state)/i.test(k) &&
      STATUS_VI_MAP[v.toUpperCase()]
    ) {
      out[k] = STATUS_VI_MAP[v.toUpperCase()];
    } else {
      out[k] = v;
    }
  }
  return out;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

async function fetchJson(url: string, authHeader: string | null, timeoutMs = 5000) {
  try {
    const headers: Record<string, string> = {};
    if (authHeader) headers['Authorization'] = authHeader;
    const res = await fetch(url, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    return { ok: true, status: res.status, data: await res.json() };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_catalog_summary',
      description: 'Lấy thống kê tổng quan kho hàng hóa SAGO (số mã hàng, biến thể màu, thương hiệu, tổng tồn kho, giá trị tồn kho, số mã cảnh báo tồn thấp).',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_products',
      description: 'Tìm kiếm hàng hóa trong PostgreSQL SAGO (4.798 mã, 22.792 biến thể màu) theo mã SKU, tên, thương hiệu hoặc loại hàng. Trả về giá bán, giá nhập, VAT, tồn kho và màu sắc.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Mã SKU hoặc tên hàng hóa cần tìm (vd: A010107-01, Cmech, bản lề)' },
          limit: { type: 'number', description: 'Số kết quả tối đa (mặc định 6, tối đa 15)' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_customers_and_debt',
      description: 'Tra cứu danh sách khách hàng B2B, mã số thuế (MST), công nợ hiện tại, hạn mức tín dụng và tỷ lệ sử dụng hạn mức từ PostgreSQL (sắp xếp giảm dần theo nguy cơ chạm trần nợ).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Tên khách hàng, mã KH hoặc MST (để trống nếu muốn xem toàn bộ để so sánh/xếp hạng)' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_orders_and_revenue',
      description: 'Lấy danh sách đơn hàng và tổng doanh thu thực tế từ PostgreSQL (có thể lọc theo trạng thái hoặc tên khách hàng/mã đơn).',
      parameters: {
        type: 'object',
        properties: {
          search: { type: 'string', description: 'Mã đơn hàng hoặc tên khách hàng (tùy chọn)' },
          status: { type: 'string', description: 'Trạng thái đơn hàng như DELIVERED, IN_TRANSIT, CONFIRMED, IN_PRODUCTION, PENDING_REVIEW (tùy chọn)' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_finance_and_quotes',
      description: 'Lấy dữ liệu hóa đơn tài chính và báo giá khách hàng từ PostgreSQL.',
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['all', 'invoices', 'quotes'],
            description: 'Chọn invoices, quotes hoặc all',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_operations_overview',
      description: 'Lấy dữ liệu vận hành thực tế từ PostgreSQL: nhà cung cấp, đơn mua hàng (PO), yêu cầu mua (PR), lệnh sản xuất, máy móc, chuyến xe, đội xe tải, kiểm định chất lượng (QC), đổi trả bảo hành (RMA).',
      parameters: {
        type: 'object',
        properties: {
          area: {
            type: 'string',
            enum: ['all', 'procurement', 'manufacturing', 'logistics', 'quality'],
            description: 'Lĩnh vực cần tra cứu (mặc định all)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_bosol_catalog',
      description: 'Tra cứu chéo kho catalogue nhôm & phụ kiện kỹ thuật BOSOL (6.979 mã profile như Xingfa, PMA, C3209, C3318, SeaAluk...).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Mã profile hoặc từ khóa vật tư nhôm (vd: C3209, C3318, Xingfa)' },
        },
        required: ['query'],
      },
    },
  },
];

const TOOL_STATUS_LABELS: Record<string, string> = {
  get_catalog_summary: 'Đang kiểm tra tổng quan kho hàng...',
  search_products: 'Đang tìm hàng hóa trong PostgreSQL...',
  get_customers_and_debt: 'Đang tra cứu công nợ & hạn mức khách hàng...',
  get_orders_and_revenue: 'Đang tổng hợp đơn hàng & doanh thu...',
  get_finance_and_quotes: 'Đang đọc hóa đơn tài chính & báo giá...',
  get_operations_overview: 'Đang kiểm tra dữ liệu vận hành...',
  search_bosol_catalog: 'Đang tra cứu catalogue nhôm BOSOL...',
};

function arrOf(r: { ok: boolean; data: unknown }): Record<string, unknown>[] {
  if (!r.ok || r.data == null) return [];
  if (Array.isArray(r.data)) return r.data as Record<string, unknown>[];
  const inner = (r.data as { data?: unknown }).data;
  return Array.isArray(inner) ? (inner as Record<string, unknown>[]) : [];
}

async function executeTool(
  name: string,
  rawArgs: Record<string, unknown>,
  authHeader: string | null,
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'get_catalog_summary': {
      const res = await fetchJson(`${BACKEND_API}/catalog/summary`, null);
      if (!res.ok || !res.data) return { error: 'Không kết nối được API kho hàng.' };
      const s = res.data;
      return {
        productsCount: fmtNum(s.productsCount),
        variantsCount: fmtNum(s.variantsCount),
        categoriesCount: fmtNum(s.categoriesCount),
        groupsCount: fmtNum(s.groupsCount),
        typesCount: fmtNum(s.typesCount),
        brandsCount: fmtNum(s.brandsCount),
        totalStockQty: fmtNum(s.totalStockQty),
        totalWeightKg: fmtNum(s.totalWeightKg),
        totalInventoryValue: fmtVnd(s.totalInventoryValue),
        lowStockCount: fmtNum(s.lowStockCount),
      };
    }

    case 'search_products': {
      const q = String(rawArgs.query || '').trim();
      const limit = Math.min(15, Math.max(1, Number(rawArgs.limit || 6)));
      if (!q) return { items: [], message: 'Thiếu từ khóa tìm kiếm.' };
      const res = await fetchJson(
        `${BACKEND_API}/catalog/products?search=${encodeURIComponent(q)}&limit=${limit}`,
        null,
      );
      const rows = arrOf(res);
      return {
        query: q,
        totalMatched: Number(res.data?.meta?.total ?? rows.length),
        items: rows.map((p) => ({
          code: p.code,
          name: p.name,
          brand: p.brandName,
          category: p.categoryName,
          type: p.typeName,
          uom: p.primaryUom,
          stockQty: `${fmtNum(p.stockQty)} ${p.primaryUom || ''}`.trim(),
          sellPrice: fmtVnd(p.sellPrice),
          costPrice: fmtVnd(p.costPrice),
          vatPercent: `${p.vatPercent ?? 0}%`,
          variantCount: p.variantCount,
          status: toViStatus(p.status),
          colors: Array.isArray(p.colorVariants)
            ? (p.colorVariants as Record<string, unknown>[]).slice(0, 6).map((v) => ({
                color: v.colorName,
                stock: fmtNum(v.stockQty),
                sellPrice: fmtVnd(v.sellPrice),
              }))
            : [],
        })),
      };
    }

    case 'get_customers_and_debt': {
      const res = await fetchJson(`${BACKEND_API}/customers`, authHeader);
      if (res.status === 401 || res.status === 403) {
        return { authError: true, message: 'Cần đăng nhập để xem danh sách khách hàng và công nợ.' };
      }
      if (!res.ok) return { error: 'Không truy cập được dữ liệu khách hàng.' };
      const all = arrOf(res);
      const qNorm = normalizeText(String(rawArgs.query || ''));
      const matched = qNorm
        ? all.filter((c) =>
            normalizeText(`${c.customerCode || ''} ${c.name || ''} ${c.taxId || ''} ${c.phone || ''}`).includes(qNorm),
          )
        : all;
      const target = matched.length > 0 ? matched : all;
      const ranked = target
        .map((c) => {
          const debt = Number(c.currentDebt ?? 0);
          const limit = Number(c.creditLimit ?? 0);
          const pct = limit > 0 ? Math.round((debt / limit) * 1000) / 10 : 0;
          return {
            code: c.customerCode,
            name: c.name,
            taxId: c.taxId,
            phone: c.phone,
            email: c.email,
            address: c.address,
            currentDebt: fmtVnd(debt),
            creditLimit: fmtVnd(limit),
            remainingCredit: fmtVnd(Math.max(0, limit - debt)),
            debtUsagePercent: `${pct}%`,
            alert: pct >= 90 ? 'CHẠM TRẦN NỢ (>=90%)' : 'Bình thường',
            ordersCount: (c._count as { orders?: number } | undefined)?.orders ?? 0,
            _pct: pct,
          };
        })
        .sort((a, b) => b._pct - a._pct)
        .map(({ _pct, ...rest }) => rest);

      const totalDebt = all.reduce((s, c) => s + Number(c.currentDebt ?? 0), 0);
      const totalLimit = all.reduce((s, c) => s + Number(c.creditLimit ?? 0), 0);

      return {
        totalCustomersInDb: all.length,
        totalDebtAllCustomers: fmtVnd(totalDebt),
        totalCreditLimitAllCustomers: fmtVnd(totalLimit),
        exactMatchFound: !qNorm || matched.length > 0,
        customers: ranked.slice(0, 15),
      };
    }

    case 'get_orders_and_revenue': {
      const search = String(rawArgs.search || '').trim();
      const status = String(rawArgs.status || '').trim();
      const qs = new URLSearchParams({ limit: '50' });
      if (search) qs.set('search', search);
      if (status) qs.set('status', status);

      const res = await fetchJson(`${BACKEND_API}/orders?${qs.toString()}`, authHeader);
      if (res.status === 401 || res.status === 403) {
        return { authError: true, message: 'Cần đăng nhập để xem đơn hàng và doanh thu.' };
      }
      if (!res.ok) return { error: 'Không truy cập được dữ liệu đơn hàng.' };

      const rows = arrOf(res);
      const totalRevenue = rows.reduce((s, o) => s + Number(o.totalAmount ?? o.finalAmount ?? 0), 0);
      const totalDepositPaid = rows.reduce((s, o) => s + Number(o.depositPaid ?? 0), 0);
      return {
        totalOrdersMatched: Number(res.data?.meta?.total ?? rows.length),
        totalRevenue: fmtVnd(totalRevenue),
        totalDepositPaid: fmtVnd(totalDepositPaid),
        orders: rows.slice(0, 15).map((o) => ({
          orderNumber: o.orderNumber,
          customer: (o.customer as { name?: string } | undefined)?.name || 'Khách lẻ',
          status: toViStatus(o.status),
          totalAmount: fmtVnd(o.totalAmount ?? o.finalAmount),
          depositPaid: fmtVnd(o.depositPaid),
          deliveryAddress: o.deliveryAddress,
          slaDeliveryDate: o.slaDeliveryDate,
        })),
      };
    }

    case 'get_finance_and_quotes': {
      const type = String(rawArgs.type || 'all');
      const out: Record<string, unknown> = {};
      if (type === 'all' || type === 'invoices') {
        const inv = await fetchJson(`${BACKEND_API}/datasets/FINANCE_INVOICES`, null);
        const rows = arrOf(inv);
        out.invoicesCount = rows.length;
        out.invoices = rows.slice(0, 15).map(translateRecordStatuses);
      }
      if (type === 'all' || type === 'quotes') {
        const qt = await fetchJson(`${BACKEND_API}/datasets/CRM_QUOTES_QUOTES`, null);
        const rows = arrOf(qt);
        out.quotesCount = rows.length;
        out.quotes = rows.slice(0, 15).map(translateRecordStatuses);
      }
      return out;
    }

    case 'get_operations_overview': {
      const area = String(rawArgs.area || 'all');
      const out: Record<string, unknown> = {};
      const tasks: Promise<void>[] = [];

      if (area === 'all' || area === 'procurement') {
        tasks.push(
          (async () => {
            const [s, pr, po] = await Promise.all([
              fetchJson(`${BACKEND_API}/procurement/suppliers`, null),
              fetchJson(`${BACKEND_API}/procurement/requests`, null),
              fetchJson(`${BACKEND_API}/procurement/orders`, null),
            ]);
            out.suppliers = arrOf(s).slice(0, 10).map((x) => ({ code: x.supplierCode, name: x.name, phone: x.phone, category: toViStatus(x.category) }));
            out.purchaseRequestsCount = arrOf(pr).length;
            out.purchaseOrders = arrOf(po).slice(0, 8).map((x) => ({ poNumber: x.poNumber, supplier: x.supplierName, totalAmount: fmtVnd(x.totalAmount), status: toViStatus(x.status) }));
          })(),
        );
      }
      if (area === 'all' || area === 'manufacturing') {
        tasks.push(
          (async () => {
            const [mo, mc] = await Promise.all([
              fetchJson(`${BACKEND_API}/manufacturing/orders`, null),
              fetchJson(`${BACKEND_API}/maintenance/machines`, null),
            ]);
            out.manufacturingOrders = arrOf(mo).slice(0, 10).map((x) => ({ moNumber: x.moNumber, product: x.productName, plannedQty: x.plannedQty, completedQty: x.completedQty, status: toViStatus(x.status) }));
            out.machines = arrOf(mc).slice(0, 10).map((x) => ({ code: x.machineCode, name: x.name, status: toViStatus(x.status), shotCounter: x.shotCounter }));
          })(),
        );
      }
      if (area === 'all' || area === 'logistics') {
        tasks.push(
          (async () => {
            const [tr, vh] = await Promise.all([
              fetchJson(`${BACKEND_API}/transportation/trips`, null),
              fetchJson(`${BACKEND_API}/datasets/FLEET_VEHICLES_VEHICLES`, null),
            ]);
            out.trips = arrOf(tr).slice(0, 10).map((x) => ({ tripNumber: x.tripNumber, vehiclePlate: x.vehiclePlate, status: toViStatus(x.status), totalStops: x.totalStops, completedStops: x.completedStops }));
            out.vehiclesCount = arrOf(vh).length;
            out.vehicles = arrOf(vh).slice(0, 8).map(translateRecordStatuses);
          })(),
        );
      }
      if (area === 'all' || area === 'quality') {
        tasks.push(
          (async () => {
            const [qc, rma] = await Promise.all([
              fetchJson(`${BACKEND_API}/quality/inspections`, null),
              fetchJson(`${BACKEND_API}/reverse-logistics/rma`, null),
            ]);
            out.qualityInspections = arrOf(qc).slice(0, 10).map(translateRecordStatuses);
            out.rmaRequests = arrOf(rma).slice(0, 10).map(translateRecordStatuses);
          })(),
        );
      }
      await Promise.all(tasks);
      return out;
    }

    case 'search_bosol_catalog': {
      const q = String(rawArgs.query || '').trim();
      if (!q) return { items: [] };
      const res = await fetchJson(
        `${BOSOL_ENGINE_URL}/api/drawing/catalog/search?q=${encodeURIComponent(q)}&limit=8`,
        null,
        6000,
      );
      if (!res.ok || !res.data) return { error: 'BOSOL Engine đang không phản hồi.' };
      return res.data;
    }

    default:
      return { error: `Không hỗ trợ công cụ: ${name}` };
  }
}

function parseToolArgs(args: unknown): Record<string, unknown> {
  if (!args) return {};
  if (typeof args === 'object') return args as Record<string, unknown>;
  if (typeof args === 'string') {
    try {
      const parsed = JSON.parse(args);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

async function runAgentStream(
  messages: ChatTurn[],
  authHeader: string | null,
  signal: AbortSignal,
  emit: (event: Record<string, unknown>) => void,
) {
  const working: ChatTurn[] = [{ role: 'system', content: SYSTEM_PROMPT }, ...messages];
  const toolsUsed: string[] = [];

  // Phase 1: Up to 3 tool-calling rounds (non-streamed to read structured tool_calls cleanly)
  for (let round = 0; round < 3; round++) {
    const resp = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        options: { temperature: 0.3, num_ctx: 8192 },
        messages: working,
        tools: TOOLS,
      }),
    });

    if (!resp.ok) {
      throw new Error(`Ollama HTTP ${resp.status}`);
    }
    const data = await resp.json();
    const assistantMsg = data?.message;
    const toolCalls: OllamaToolCall[] = Array.isArray(assistantMsg?.tool_calls)
      ? assistantMsg.tool_calls
      : [];

    if (toolCalls.length === 0) {
      // No tools needed — stream the final natural response cleanly if empty,
      // or emit content directly chunk-by-chunk for smooth UX!
      const content = String(assistantMsg?.content || '').trim();
      if (content) {
        const chunkSize = 18;
        for (let i = 0; i < content.length; i += chunkSize) {
          if (signal.aborted) return { fullText: content.slice(0, i), toolsUsed };
          emit({ type: 'delta', text: content.slice(i, i + chunkSize) });
          await new Promise((r) => setTimeout(r, 8));
        }
        return { fullText: content, toolsUsed };
      }
      break;
    }

    // Record assistant tool_calls turn and execute all requested tools in parallel
    working.push({
      role: 'assistant',
      content: String(assistantMsg?.content || ''),
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      const fnName = tc.function?.name;
      if (!fnName) continue;
      toolsUsed.push(fnName);
      emit({ type: 'status', text: TOOL_STATUS_LABELS[fnName] || `Đang gọi ${fnName}...` });
      const args = parseToolArgs(tc.function.arguments);
      const result = await executeTool(fnName, args, authHeader);
      working.push({
        role: 'tool',
        content: JSON.stringify(result),
      });
    }

    // After executing tools, jump straight to streaming final synthesis if round >= 1
    // or continue loop so the model can chain a second tool call if needed.
    if (round >= 0 && round === 2) {
      break;
    }
    // Check if the model still wants more tools in the next round, OR stream immediately when toolsUsed populated
    // Streaming final synthesis directly after tool results is MUCH faster and gives genuine word-by-word UX!
    emit({ type: 'status', text: 'Đang tổng hợp câu trả lời...' });
    const streamRes = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: true,
        options: { temperature: 0.25, num_ctx: 8192 },
        messages: working,
      }),
    });

    if (!streamRes.ok || !streamRes.body) {
      throw new Error(`Ollama stream HTTP ${streamRes.status}`);
    }

    const reader = streamRes.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          const delta = String(parsed?.message?.content || '');
          if (delta) {
            fullText += delta;
            emit({ type: 'delta', text: delta });
          }
        } catch {
          // ignore partial JSON line
        }
      }
    }
    return { fullText, toolsUsed };
  }

  return { fullText: 'Xin lỗi, tôi chưa thể tổng hợp câu trả lời lúc này.', toolsUsed };
}

async function runOfflineFallback(question: string, authHeader: string | null): Promise<string> {
  const norm = normalizeText(question);
  const parts: string[] = [
    '> *Ollama (`qwen2.5:7b`) hiện đang ngoại tuyến — trả lời nhanh trực tiếp từ PostgreSQL:*',
  ];
  if (/(cong no|du no|tran no|khach hang|mst|\d{10})/.test(norm)) {
    const r = await executeTool('get_customers_and_debt', { query: question }, authHeader);
    if (r.authError) {
      parts.push('Bạn cần **đăng nhập** để xem công nợ khách hàng.');
    } else if (Array.isArray(r.customers)) {
      parts.push('**Công nợ khách hàng:**');
      for (const c of r.customers.slice(0, 6) as Record<string, unknown>[]) {
        parts.push(`- **${c.name}** (MST: ${c.taxId || '-'}): **${c.currentDebt}** / ${c.creditLimit} (${c.debtUsagePercent})`);
      }
    }
  } else if (/(doanh thu|don hang)/.test(norm)) {
    const r = await executeTool('get_orders_and_revenue', {}, authHeader);
    if (r.authError) {
      parts.push('Bạn cần **đăng nhập** để xem đơn hàng và doanh thu.');
    } else {
      parts.push(`Tổng đơn hàng: **${r.totalOrdersMatched}** • Tổng doanh thu: **${r.totalRevenue}**`);
    }
  } else {
    const s = await executeTool('get_catalog_summary', {}, authHeader);
    parts.push(
      `Kho hàng hiện có **${s.productsCount} mã hàng** (${s.variantsCount} biến thể) • Tổng tồn **${s.totalStockQty}** • Giá trị tồn **${s.totalInventoryValue}**.`,
    );
  }
  return parts.join('\n\n');
}

function buildHistoryTurns(rawHistory: string | null, currentMessage: string): ChatTurn[] {
  const turns: ChatTurn[] = [];
  if (rawHistory) {
    try {
      const parsed = JSON.parse(rawHistory);
      if (Array.isArray(parsed)) {
        for (const m of parsed.slice(-12)) {
          const role = m?.role === 'assistant' ? 'assistant' : m?.role === 'user' ? 'user' : null;
          const content = String(m?.content || '').trim();
          if (role && content) {
            turns.push({ role, content: content.slice(0, 2500) });
          }
        }
      }
    } catch {
      // ignore invalid history JSON
    }
  }
  turns.push({ role: 'user', content: currentMessage });
  return turns;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const message = String(formData.get('message') || '').trim();
    const rawHistory = formData.get('history') ? String(formData.get('history')) : null;
    const wantsStream = String(formData.get('stream') ?? 'false') === 'true';
    const file = formData.get('file') as File | null;
    const filename = file?.name || '';
    const authHeader = req.headers.get('authorization');

    // 1. Có đính kèm bản vẽ / ảnh / PDF -> chuyển thẳng sang BOSOL AI Drawing Engine (qwen2.5vl:7b)
    if (file && file.size > 0) {
      const analyzeWithBosol = async () => {
        const bosolForm = new FormData();
        bosolForm.append('file', file, filename || 'drawing.pdf');
        bosolForm.append('mode', 'auto');
        const bosolRes = await fetch(`${BOSOL_ENGINE_URL}/api/drawing/analyze`, {
          method: 'POST',
          body: bosolForm,
          signal: AbortSignal.timeout(120000),
        });
        if (!bosolRes.ok) throw new Error(`BOSOL HTTP ${bosolRes.status}`);
        const raw = await bosolRes.json();
        const rewrite = (s: unknown) =>
          typeof s === 'string'
            ? s
                .replaceAll('/static/catalog_images/', '/api/bosol/image/')
                .replaceAll('/api/drawing/obb-overlay/', '/api/bosol/obb-overlay/')
            : s;
        return {
          status: 'SUCCESS',
          reply: rewrite(raw.reportMarkdown) || 'Đã phân tích bản vẽ bằng BOSOL AI.',
          docType: raw.isCadDrawing ? 'CAD_DRAWING' : 'PDF_DOCUMENT',
          extractedItems: raw.extractedItems || [],
          titleBlock: raw.titleBlock || {},
          pageImages: Array.isArray(raw.pageImages) ? raw.pageImages.map(rewrite) : [],
          engine: raw.engine,
        };
      };

      if (wantsStream) {
        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          async start(controller) {
            const send = (obj: Record<string, unknown>) =>
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
            send({ type: 'status', text: 'Đang phân tích bản vẽ bằng BOSOL AI (qwen2.5vl:7b)...' });
            try {
              const out = await analyzeWithBosol();
              send({ type: 'delta', text: String(out.reply) });
              send({
                type: 'meta',
                engine: out.engine,
                extractedItems: out.extractedItems,
                titleBlock: out.titleBlock,
              });
            } catch (err) {
              send({
                type: 'delta',
                text: `Chưa kết nối được bộ máy đọc bản vẽ BOSOL AI (${err instanceof Error ? err.message : 'offline'}).`,
              });
            }
            send({ type: 'done' });
            controller.close();
          },
        });
        return new Response(stream, {
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
          },
        });
      }

      try {
        return NextResponse.json(await analyzeWithBosol());
      } catch (err) {
        return NextResponse.json({
          status: 'ERROR',
          reply: `Chưa kết nối được bộ máy đọc bản vẽ BOSOL AI (${err instanceof Error ? err.message : 'offline'}).`,
        });
      }
    }

    // 2. Conversational Agent (Multi-turn Memory + Tool Calling + Streaming)
    const turns = buildHistoryTurns(rawHistory, message || 'Xin chào');

    if (wantsStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const send = (obj: Record<string, unknown>) => {
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
            } catch {
              // stream closed
            }
          };

          try {
            const result = await runAgentStream(turns, authHeader, req.signal, send);
            send({
              type: 'meta',
              engine: result.toolsUsed.length
                ? `SAGO_AGENT (${OLLAMA_MODEL} + ${Array.from(new Set(result.toolsUsed)).join(', ')})`
                : `SAGO_AGENT (${OLLAMA_MODEL})`,
              toolsUsed: Array.from(new Set(result.toolsUsed)),
            });
          } catch (err) {
            if (!req.signal.aborted) {
              const fb = await runOfflineFallback(message, authHeader);
              send({ type: 'delta', text: fb });
              send({ type: 'meta', engine: 'SAGO_POSTGRES_OFFLINE_FALLBACK', toolsUsed: [] });
              console.warn('AI stream fallback:', err instanceof Error ? err.message : err);
            }
          } finally {
            send({ type: 'done' });
            try {
              controller.close();
            } catch {
              // already closed
            }
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        },
      });
    }

    // Non-streaming JSON mode (for widgets / curl)
    let fullText = '';
    let toolsUsed: string[] = [];
    let engine = `SAGO_AGENT (${OLLAMA_MODEL})`;
    try {
      const res = await runAgentStream(turns, authHeader, req.signal, (ev) => {
        if (ev.type === 'delta' && typeof ev.text === 'string') fullText += ev.text;
      });
      fullText = res.fullText || fullText;
      toolsUsed = Array.from(new Set(res.toolsUsed));
      if (toolsUsed.length) engine = `SAGO_AGENT (${OLLAMA_MODEL} + ${toolsUsed.join(', ')})`;
    } catch {
      fullText = await runOfflineFallback(message, authHeader);
      engine = 'SAGO_POSTGRES_OFFLINE_FALLBACK';
    }

    return NextResponse.json({
      status: 'SUCCESS',
      reply: fullText,
      engine,
      toolsUsed,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
