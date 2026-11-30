export function formatBdt(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "৳0.00";
  return `৳${num.toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBdtDecimals(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "৳0.00";
  return `৳${num.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Ensures Cloudinary URLs are always served as compressed .webp at optimal width,
 * while passing local /demo/ fallback images cleanly.
 */
export function optimizeWebpUrl(url?: string, width = 800): string {
  if (!url) return "/demo/cap-towel.svg";
  if (url.startsWith("/") || !url.includes("res.cloudinary.com")) return url;
  if (url.includes("/image/upload/") && !url.includes("f_webp")) {
    return url.replace("/image/upload/", `/image/upload/f_webp,q_auto:good,w_${width},c_limit/`);
  }
  return url;
}

export function getEffectiveVariantPrice(variant?: {
  regularPrice: number;
  salePrice?: number;
}): { effective: number; regular: number; isOnSale: boolean; discountPercent: number } {
  if (!variant) return { effective: 0, regular: 0, isOnSale: false, discountPercent: 0 };
  const regular = Number(variant.regularPrice || 0);
  const sale =
    variant.salePrice !== undefined && variant.salePrice !== null ? Number(variant.salePrice) : undefined;
  const isOnSale = sale !== undefined && sale < regular && sale >= 0;
  const effective = isOnSale ? sale : regular;
  const discountPercent =
    isOnSale && regular > 0 ? Math.round(((regular - effective) / regular) * 100) : 0;
  return { effective, regular, isOnSale, discountPercent };
}

export function buildWhatsappDirectLink(params: {
  whatsappNumber?: string;
  title: string;
  slug: string;
  price: number;
  variantLabel?: string;
  qty?: number;
}): string {
  const phone = (params.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8801700000000").replace(
    /\D/g,
    ""
  );
  const storeUrl = (process.env.NEXT_PUBLIC_STORE_URL || "https://babyzeebd.com").replace(/\/$/, "");
  const text = `Hello Babyzee, I want to purchase:\n\nProduct: ${params.title}${
    params.variantLabel ? ` (${params.variantLabel})` : ""
  }\nQty: ${params.qty || 1}\nPrice: ৳${params.price}\nLink: ${storeUrl}/product/${params.slug}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
