export const API_BASE = (
  (typeof window === "undefined" ? process.env.API_INTERNAL_URL : undefined) ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

export interface Category {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imagePublicId?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface SiteMedia {
  headerLogoUrl: string;
  winterDealsUrl: string;
  babyBoySetUrl: string;
  newbornComboUrl: string;
  retailStoreUrl: string;
  newArrivalsUrl: string;
  letsPlayUrl: string;
  seasonalLookbookUrl: string;
}

export interface SiteConfig {
  _id: string;
  showOutOfStockProducts: boolean;
  media: SiteMedia;
}

export interface HeroBanner {
  _id: string;
  title: string;
  imageUrl: string;
  publicId?: string;
  linkUrl: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface ProductVariant {
  sku: string;
  barcode?: string;
  color?: string;
  colorHex?: string;
  size?: string;
  costPrice: number;
  regularPrice: number;
  salePrice?: number;
  stock: number;
}

export interface ProductImage {
  publicId: string;
  url: string;
  alt?: string;
  color?: string;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  brand?: string;
  categoryId: Category | string;
  subCategoryId?: Category | string | null;
  description?: string;
  shippingInfo?: string;
  tags: string[];
  isFeatured: boolean;
  isDeal: boolean;
  isActive: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  soldCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  role: "customer" | "admin";
  addresses: Array<{
    label: string;
    area: string;
    city: string;
    fullAddress: string;
    isDefault?: boolean;
  }>;
  wishlist: Product[] | string[];
  dueBalance: number;
}

export interface SaleRecord {
  _id: string;
  invoiceNo: string;
  channel: "pos" | "online" | "whatsapp";
  status: string;
  customerSnapshot: { name?: string; phone?: string; address?: string; city?: string };
  items: Array<{
    productId: string;
    sku: string;
    barcode?: string;
    title: string;
    color?: string;
    size?: string;
    imageUrl?: string;
    qty: number;
    unitCost: number;
    unitPrice: number;
    lineDiscount: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discountType: "percent" | "flat";
  discountValue: number;
  discountAmount: number;
  deliveryFee: number;
  rounding: number;
  grandTotal: number;
  payments: {
    cash: number;
    bkash: number;
    nagad: number;
    card: number;
    cod: number;
    paidTotal: number;
    dueAmount: number;
    dueCollected: number;
    changeGiven: number;
  };
  profitSnapshot: { totalCost: number; grossProfit: number };
  notes?: string;
  createdAt: string;
}

export interface ShiftRecord {
  _id: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string | null;
  status: "open" | "closed";
  openingFloat: number;
  expectedCash: number;
  countedCash?: number;
  variance?: number;
  totals: {
    cash: number;
    bkash: number;
    nagad: number;
    card: number;
    salesCount: number;
    grossSales: number;
    discounts: number;
    dueCreated: number;
    dueCollected: number;
  };
  notes?: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: string;
}

const AUTH_TOKEN_KEY = "bz_auth_token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const authToken = options.token || getAuthToken();
  if (authToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${authToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: options.cache || "no-store",
  });

  const json = (await res.json().catch(() => ({
    ok: false,
    error: `HTTP ${res.status}`,
  }))) as ApiResponse<T>;

  if (!res.ok || !json.ok) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

export async function uploadProductImages(files: File[]) {
  const form = new FormData();
  for (const f of files) form.append("images", f);
  const res = await apiFetch<Array<{ publicId: string; url: string }>>("/api/admin/upload", {
    method: "POST",
    body: form,
  });
  return res.data;
}

export function getExcelExportUrl(type: "products" | "sales"): string {
  return `${API_BASE}/api/admin/export/${type}`;
}
