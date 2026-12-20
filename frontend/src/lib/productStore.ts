'use client';

export type StockStatus = 'SAN_SANG' | 'SAP_HET' | 'HET_HANG';

export interface CategoryRecord {
  id: string;
  code: string;
  name: string;
  description: string;
  productCount?: number;
}

export interface ProductTypeRecord {
  id: string;
  code: string;
  name: string;
  categoryCode?: string | null;
  categoryName: string;
  description: string;
  productCount?: number;
}

export interface BrandRecord {
  id: string;
  code: string;
  name: string;
  origin: string;
  description: string;
  productCount?: number;
}

export interface ProductGroupRecord {
  id: string;
  code: string;
  name: string;
  categoryCode?: string | null;
  categoryName: string;
  defaultUom: string;
  defaultDensity: number;
  description: string;
  productCount?: number;
}

export interface ProductColorVariant {
  id: string;
  colorName: string;
  colorCode: string;
  uom: string;
  costPrice: number;
  sellPrice: number;
  stockQty: number;
  weightKg: number;
  vatPercent?: number;
  imageUrl?: string;
  note?: string;
  contractPrices?: ProductContractPrices;
}

export interface ProductContractPrices {
  production?: number; // Đơn giá khoán SX
  factory?: number; // Giá khoán cho nhà máy
  hod?: number; // Giá khoán HOD
  cfo?: number; // Giá khoán CFO
  ceo?: number; // Giá khoán CEO
  sales?: number; // Đơn giá khoán KD
}

export interface ProductItem {
  id: string;
  // 1. Thông tin cơ bản (1 - 9)
  code: string;
  name: string;
  categoryCode?: string;
  groupCode?: string;
  typeCode?: string;
  brandCode?: string;
  typeName: string;
  categoryName: string;
  groupName: string;
  brandName: string;
  manufacturer?: string;
  description?: string;
  productActiveStatus?: string;

  // 2. Hình ảnh và tài liệu (10 - 15)
  thumbnailUrl?: string;
  realPhotoUrl?: string;
  crossSectionImageUrl?: string;
  technicalDrawingFile?: string;
  manualDocumentFile?: string;
  cadPdfFile?: string;

  // 3. Thông số kỹ thuật (16 - 25)
  material?: string;
  lengthMm: number;
  widthMm: number;
  heightMm?: number;
  thicknessMm: number;
  weightPerUnitKg: number;
  color?: string;
  specText: string;
  crossSectionSize?: string;
  additionalSpecs?: string;
  density: number;

  // 4. Giá và đơn vị tính (26 - 33)
  primaryUom: string;
  secondaryUom: string;
  conversionNote?: string;
  costPrice: number;
  sellPrice: number;
  minSellPrice?: number;
  maxSellPrice?: number;
  wholesalePrice?: number;
  vatPercent?: number;
  processingCost?: number;

  // 5. Quản lý kho (34 - 39)
  warehouseName?: string;
  storageBin?: string;
  warehouseLocation: string;
  stockQty: number;
  minStockQty: number;
  maxStockQty?: number;
  warningStockQty?: number;
  reservedQty: number;

  // 6. Nhà cung cấp (40 - 43)
  supplierOrWorkshop: string;
  supplierItemCode?: string;
  supplierImportPrice?: number;
  leadTimeDays?: number;

  // 7. Thông tin sản xuất (44 - 49)
  bomLevelData?: string;
  productionProcess?: string;
  machiningStages?: string;
  productionTime?: string;
  scrapRatePercent?: number;
  relatedProducts?: string;

  // Biến thể màu sắc & Giá khoán theo cấu trúc Excel
  variantCount?: number;
  colorVariants?: ProductColorVariant[];
  contractPrices?: ProductContractPrices;

  aiAliases: string[];
  status: StockStatus;
  createdFromReceiptId?: string | null;
  createdFromReceiptCode?: string | null;
}

export interface CatalogSummary {
  categoriesCount: number;
  typesCount: number;
  brandsCount: number;
  groupsCount: number;
  productsCount: number;
  variantsCount: number;
  receiptsCount: number;
  totalStockQty: number;
  totalWeightKg: number;
  totalInventoryValue: number;
  lowStockCount: number;
}

export interface PaginatedProductsResponse {
  data: ProductItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InboundReceiptLine {
  id?: string;
  lineId?: string;
  mode: 'EXISTING' | 'NEW';
  itemId?: string | null;
  itemSku: string;
  itemName: string;
  variantId?: string | null;
  colorName: string;
  uom: string;
  qty: number;
  costPrice: number;
  sellPrice: number;
  weightKg: number;
  categoryCode?: string | null;
  typeCode?: string | null;
  brandCode?: string | null;
  groupCode?: string | null;
}

export interface InboundReceipt {
  id: string;
  receiptCode: string;
  createdAt: string;
  warehouseName: string;
  supplierName: string;
  note: string;
  lines: InboundReceiptLine[];
}

export interface DrawingMatchCandidate {
  id: string;
  code: string;
  name: string;
  categoryName: string;
  typeName: string;
  groupName: string;
  brandName: string;
  uom: string;
  thumbnailUrl: string;
  sellPrice: number;
  costPrice: number;
  stockQty: number;
  variantCount: number;
  matchedColor: {
    id: string;
    colorName: string;
    stockQty: number;
    sellPrice: number;
  } | null;
  inStockColors: Array<{
    colorName: string;
    stockQty: number;
    sellPrice: number;
  }>;
  reason: string;
}

export interface DrawingItemMatchResult {
  key: string;
  inputSku: string;
  inputName: string;
  inputColor: string;
  requiredQty: number;
  matchType: 'EXACT_SKU' | 'PARTIAL_SKU' | 'NAME_MATCH' | 'NONE';
  matchScore: number;
  stockStatus: 'ENOUGH' | 'PARTIAL' | 'OUT_OF_STOCK' | 'NOT_FOUND';
  shortageQty: number;
  matchedItem: DrawingMatchCandidate | null;
  suggestions: DrawingMatchCandidate[];
  recommendation: string;
}

export interface DrawingMatchResponse {
  results: DrawingItemMatchResult[];
  summary: {
    totalLines: number;
    exactMatched: number;
    fuzzyMatched: number;
    notFound: number;
    enoughStock: number;
    shortageLines: number;
    outOfStockLines: number;
    estimatedTotalSellValue: number;
    estimatedTotalCostValue: number;
  };
}

export const CATALOG_API_BASE =
  (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '') + '/catalog';

export function computeStockStatus(stockQty: number, minStockQty: number): StockStatus {
  if (stockQty <= 0) return 'HET_HANG';
  if (stockQty <= minStockQty) return 'SAP_HET';
  return 'SAN_SANG';
}

export function clearLegacyProductLocalStorage() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('sago_product_catalog_store_v2');
    localStorage.removeItem('sago_product_catalog_store_v1');
  } catch {
    // ignore storage access errors
  }
}

export function notifyCatalogUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sago-product-store-updated'));
  }
}

async function catalogFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${CATALOG_API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = Array.isArray(err.message) ? err.message.join(', ') : err.message || res.statusText;
    throw new Error(msg || 'Lỗi kết nối máy chủ danh mục');
  }
  return res.json() as Promise<T>;
}

export const catalogApi = {
  getSummary: () => catalogFetch<CatalogSummary>('/summary'),

  // Categories
  listCategories: () => catalogFetch<CategoryRecord[]>('/categories'),
  createCategory: (body: { code: string; name: string; description?: string }) =>
    catalogFetch<CategoryRecord>('/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id: string, body: { code: string; name: string; description?: string }) =>
    catalogFetch<CategoryRecord>(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteCategory: (id: string) =>
    catalogFetch<{ deleted: boolean }>(`/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Types
  listTypes: () => catalogFetch<ProductTypeRecord[]>('/types'),
  createType: (body: {
    code: string;
    name: string;
    categoryCode?: string;
    description?: string;
  }) => catalogFetch<ProductTypeRecord>('/types', { method: 'POST', body: JSON.stringify(body) }),
  updateType: (
    id: string,
    body: { code: string; name: string; categoryCode?: string; description?: string },
  ) =>
    catalogFetch<ProductTypeRecord>(`/types/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteType: (id: string) =>
    catalogFetch<{ deleted: boolean }>(`/types/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Brands
  listBrands: () => catalogFetch<BrandRecord[]>('/brands'),
  createBrand: (body: { code: string; name: string; origin?: string; description?: string }) =>
    catalogFetch<BrandRecord>('/brands', { method: 'POST', body: JSON.stringify(body) }),
  updateBrand: (
    id: string,
    body: { code: string; name: string; origin?: string; description?: string },
  ) =>
    catalogFetch<BrandRecord>(`/brands/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteBrand: (id: string) =>
    catalogFetch<{ deleted: boolean }>(`/brands/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Groups
  listGroups: () => catalogFetch<ProductGroupRecord[]>('/groups'),
  createGroup: (body: {
    code: string;
    name: string;
    categoryCode?: string;
    defaultUom?: string;
    defaultDensity?: number;
    description?: string;
  }) => catalogFetch<ProductGroupRecord>('/groups', { method: 'POST', body: JSON.stringify(body) }),
  updateGroup: (
    id: string,
    body: {
      code: string;
      name: string;
      categoryCode?: string;
      defaultUom?: string;
      defaultDensity?: number;
      description?: string;
    },
  ) =>
    catalogFetch<ProductGroupRecord>(`/groups/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteGroup: (id: string) =>
    catalogFetch<{ deleted: boolean }>(`/groups/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Products
  listProducts: (params: {
    page?: number;
    limit?: number;
    search?: string;
    sku?: string;
    name?: string;
    categoryCode?: string;
    groupCode?: string;
    typeCode?: string;
    brandCode?: string;
    status?: string;
    minPrice?: string;
    maxPrice?: string;
    minStock?: string;
    sortBy?: 'sku' | 'name' | 'stock' | 'price';
    sortDir?: 'asc' | 'desc';
  }) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set('page', String(params.page));
    if (params.limit) sp.set('limit', String(params.limit));
    if (params.search?.trim()) sp.set('search', params.search.trim());
    if (params.sku?.trim()) sp.set('sku', params.sku.trim());
    if (params.name?.trim()) sp.set('name', params.name.trim());
    if (params.categoryCode && params.categoryCode !== 'ALL')
      sp.set('categoryCode', params.categoryCode);
    if (params.groupCode && params.groupCode !== 'ALL') sp.set('groupCode', params.groupCode);
    if (params.typeCode && params.typeCode !== 'ALL') sp.set('typeCode', params.typeCode);
    if (params.brandCode && params.brandCode !== 'ALL') sp.set('brandCode', params.brandCode);
    if (params.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params.minPrice !== undefined && params.minPrice !== '') sp.set('minPrice', params.minPrice);
    if (params.maxPrice !== undefined && params.maxPrice !== '') sp.set('maxPrice', params.maxPrice);
    if (params.minStock !== undefined && params.minStock !== '') sp.set('minStock', params.minStock);
    if (params.sortBy) sp.set('sortBy', params.sortBy);
    if (params.sortDir) sp.set('sortDir', params.sortDir);
    return catalogFetch<PaginatedProductsResponse>(`/products?${sp.toString()}`);
  },
  getProduct: (idOrSku: string) =>
    catalogFetch<ProductItem>(`/products/${encodeURIComponent(idOrSku)}`),
  createProduct: (body: Record<string, any>) =>
    catalogFetch<ProductItem>('/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: string, body: Record<string, any>) =>
    catalogFetch<ProductItem>(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteProduct: (id: string) =>
    catalogFetch<{ deleted: boolean }>(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Match extracted drawing items against all 4,798 SKUs & 22,792 color variants in PostgreSQL
  matchDrawingItems: (
    items: Array<{
      key?: string;
      sku?: string;
      name?: string;
      color?: string;
      qty?: number;
      brand?: string;
    }>,
  ) =>
    catalogFetch<DrawingMatchResponse>('/match-drawing-items', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  // Inbound receipts
  listInboundReceipts: () => catalogFetch<InboundReceipt[]>('/inbound-receipts'),
  createInboundReceipt: (body: Record<string, any>) =>
    catalogFetch<InboundReceipt>('/inbound-receipts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateInboundReceipt: (id: string, body: Record<string, any>) =>
    catalogFetch<InboundReceipt>(`/inbound-receipts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteInboundReceipt: (id: string) =>
    catalogFetch<{ deleted: boolean; receiptCode: string }>(
      `/inbound-receipts/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    ),
};
