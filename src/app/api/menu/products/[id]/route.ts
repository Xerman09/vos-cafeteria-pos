import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { deleteProduct, updateProduct } from "@/lib/menu-store";
import type {
  CategorySlug,
  ProductInput,
  ProductItemType,
  ProductVariant,
} from "@/lib/menu-types";

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const patch: Partial<ProductInput> = {};

    if (typeof body.productCode === "string") {
      patch.productCode = body.productCode.trim().toUpperCase();
    }
    if (body.barcode !== undefined) {
      patch.barcode =
        typeof body.barcode === "string" && body.barcode.trim()
          ? body.barcode.trim()
          : null;
    }
    if (body.itemType === "cooked" || body.itemType === "packaged") {
      patch.itemType = body.itemType;
    }
    if (typeof body.name === "string") {
      patch.name = body.name.trim();
    }
    if (typeof body.categorySlug === "string") {
      patch.categorySlug = body.categorySlug as CategorySlug;
    }
    if (typeof body.unit === "string") {
      patch.unit = body.unit.trim() || "serving";
    }
    if (body.pricingMode === "fixed" || body.pricingMode === "variants") {
      patch.pricingMode = body.pricingMode;
    }
    if (Array.isArray(body.variants)) {
      patch.variants = (body.variants as ProductVariant[]).map((v, idx) => ({
        id: v.id || `v-${Date.now()}-${idx}`,
        label: String(v.label ?? "").trim(),
        price: Math.round(Number(v.price ?? 0) * 100) / 100,
      }));
    }
    if (body.sellingPrice !== undefined) {
      patch.sellingPrice = Math.round(Number(body.sellingPrice) * 100) / 100;
    }
    if (body.pricingMode === "variants" && patch.variants && patch.variants.length > 0) {
      patch.sellingPrice = Math.min(...patch.variants.map((v) => v.price));
    }
    if (body.costPrice !== undefined) {
      patch.costPrice =
        body.costPrice === null || body.costPrice === ""
          ? null
          : Math.round(Number(body.costPrice) * 100) / 100;
    }
    if (typeof body.trackStock === "boolean") {
      patch.trackStock = body.trackStock;
    }
    if (body.stockQty !== undefined) {
      patch.stockQty =
        body.stockQty === null || body.stockQty === ""
          ? null
          : Math.max(0, Math.floor(Number(body.stockQty)));
    }
    if (body.lowStockThreshold !== undefined) {
      patch.lowStockThreshold =
        body.lowStockThreshold === null || body.lowStockThreshold === ""
          ? null
          : Math.max(0, Math.floor(Number(body.lowStockThreshold)));
    }
    if (body.imageUrl !== undefined) {
      patch.imageUrl =
        typeof body.imageUrl === "string" && body.imageUrl.trim()
          ? body.imageUrl.trim()
          : null;
    }
    if (typeof body.isAvailableToday === "boolean") {
      patch.isAvailableToday = body.isAvailableToday;
    }

    const result = await updateProduct(id, patch);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update product.";
    return NextResponse.json({ message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const result = await deleteProduct(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete product.";
    return NextResponse.json({ message }, { status: 404 });
  }
}
