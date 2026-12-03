import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import {
  MENU_CATEGORIES,
  type CategorySlug,
  type ProductInput,
  type ProductItemType,
  type ProductVariant,
} from "@/lib/menu-types";
import { createProduct, listProducts } from "@/lib/menu-store";

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

const VALID_SLUGS = new Set<string>(MENU_CATEGORIES.map((c) => c.slug));

function parseProductInput(body: Record<string, unknown>): {
  data?: ProductInput;
  error?: string;
} {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const productCode =
    typeof body.productCode === "string"
      ? body.productCode.trim().toUpperCase()
      : "";
  const categorySlug =
    typeof body.categorySlug === "string" ? body.categorySlug : "";
  const unit = typeof body.unit === "string" && body.unit.trim() ? body.unit.trim() : "serving";
  const pricingMode = body.pricingMode === "variants" ? "variants" : "fixed";

  if (!name) return { error: "Product name is required." };
  if (!productCode) return { error: "Product code is required." };
  if (!VALID_SLUGS.has(categorySlug)) {
    return { error: "Please select a valid category." };
  }

  let variants: ProductVariant[] = [];
  if (pricingMode === "variants") {
    if (!Array.isArray(body.variants) || body.variants.length === 0) {
      return { error: "Add at least one portion/size variant with an amount." };
    }
    for (let i = 0; i < body.variants.length; i++) {
      const v = body.variants[i] as Record<string, unknown>;
      const label = typeof v?.label === "string" ? v.label.trim() : "";
      const price = Number(v?.price);
      if (!label) return { error: `Variant #${i + 1} needs a label (e.g. Half, Whole).` };
      if (!Number.isFinite(price) || price < 0) {
        return { error: `Variant "${label}" must have a valid amount.` };
      }
      variants.push({
        id: typeof v?.id === "string" && v.id ? v.id : `v-${Date.now()}-${i}`,
        label,
        price: Math.round(price * 100) / 100,
      });
    }
  }

  const rawSellingPrice =
    pricingMode === "variants"
      ? Math.min(...variants.map((v) => v.price))
      : Number(body.sellingPrice);

  if (!Number.isFinite(rawSellingPrice) || rawSellingPrice < 0) {
    return { error: "Selling amount must be a valid non-negative number." };
  }

  const hasCost =
    body.costPrice !== null &&
    body.costPrice !== undefined &&
    body.costPrice !== "";
  const costPrice = hasCost ? Number(body.costPrice) : null;
  if (costPrice !== null && (!Number.isFinite(costPrice) || costPrice < 0)) {
    return { error: "Cost price must be a valid non-negative number." };
  }

  const trackStock = Boolean(body.trackStock);
  const hasStockQty =
    body.stockQty !== null &&
    body.stockQty !== undefined &&
    body.stockQty !== "";
  const stockQty = trackStock && hasStockQty ? Math.max(0, Math.floor(Number(body.stockQty))) : null;
  const hasLowStock =
    body.lowStockThreshold !== null &&
    body.lowStockThreshold !== undefined &&
    body.lowStockThreshold !== "";
  const lowStockThreshold =
    trackStock && hasLowStock
      ? Math.max(0, Math.floor(Number(body.lowStockThreshold)))
      : null;
  const barcode =
    typeof body.barcode === "string" && body.barcode.trim()
      ? body.barcode.trim()
      : null;
  const itemType = body.itemType === "packaged" ? "packaged" : "cooked";
  const imageUrl =
    typeof body.imageUrl === "string" && body.imageUrl.trim()
      ? body.imageUrl.trim()
      : null;

  return {
    data: {
      productCode,
      barcode,
      name,
      itemType,
      categorySlug: categorySlug as CategorySlug,
      unit,
      pricingMode,
      sellingPrice: Math.round(rawSellingPrice * 100) / 100,
      costPrice: costPrice !== null ? Math.round(costPrice * 100) / 100 : null,
      variants,
      trackStock,
      stockQty,
      lowStockThreshold,
      imageUrl,
      isAvailableToday: body.isAvailableToday !== false,
    },
  };
}

export async function GET() {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const result = await listProducts();
  return NextResponse.json({
    categories: MENU_CATEGORIES,
    products: result.products,
    source: result.source,
  });
}

export async function POST(request: Request) {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = parseProductInput(body);
    if (parsed.error || !parsed.data) {
      return NextResponse.json({ message: parsed.error }, { status: 400 });
    }

    const result = await createProduct(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to register product.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
