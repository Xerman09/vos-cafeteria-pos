import { promises as fs } from "fs";
import path from "path";
import type {
  CategorySlug,
  MenuProduct,
  ProductInput,
  ProductItemType,
  ProductVariant,
} from "@/lib/menu-types";

const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "cafeteria-menu.json");

const PACKAGED_CATEGORIES = new Set<CategorySlug>([
  "softdrinks",
  "inumin",
  "biscuits",
  "junkfood",
  "noodles",
  "addons",
]);

const SEED_PRODUCTS: MenuProduct[] = [
  {
    id: "prod-1",
    productCode: "ULM-001",
    barcode: null,
    name: "Pork Adobo",
    itemType: "cooked",
    categorySlug: "ulam",
    unit: "serving",
    pricingMode: "variants",
    sellingPrice: 45,
    costPrice: 28,
    variants: [
      { id: "v-1", label: "Half", price: 45 },
      { id: "v-2", label: "Whole", price: 80 },
    ],
    trackStock: false,
    stockQty: null,
    lowStockThreshold: null,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-2",
    productCode: "ULM-002",
    barcode: null,
    name: "Pork Sinigang",
    itemType: "cooked",
    categorySlug: "ulam",
    unit: "serving",
    pricingMode: "variants",
    sellingPrice: 50,
    costPrice: 32,
    variants: [
      { id: "v-3", label: "Half", price: 50 },
      { id: "v-4", label: "Whole", price: 90 },
    ],
    trackStock: false,
    stockQty: null,
    lowStockThreshold: null,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-3",
    productCode: "SLG-001",
    barcode: null,
    name: "Beef Tapa Silog",
    itemType: "cooked",
    categorySlug: "silog",
    unit: "plate",
    pricingMode: "fixed",
    sellingPrice: 115,
    costPrice: 68,
    variants: [],
    trackStock: false,
    stockQty: null,
    lowStockThreshold: null,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-4",
    productCode: "KNN-001",
    barcode: null,
    name: "Plain Rice",
    itemType: "cooked",
    categorySlug: "kanin",
    unit: "cup",
    pricingMode: "variants",
    sellingPrice: 10,
    costPrice: 6,
    variants: [
      { id: "v-7", label: "Half", price: 10 },
      { id: "v-8", label: "Whole", price: 15 },
    ],
    trackStock: false,
    stockQty: null,
    lowStockThreshold: null,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-5",
    productCode: "SFT-001",
    barcode: "4801981116010",
    name: "Coca-Cola",
    itemType: "packaged",
    categorySlug: "softdrinks",
    unit: "bottle",
    pricingMode: "variants",
    sellingPrice: 22,
    costPrice: 16,
    variants: [
      { id: "v-s1", label: "Mismo 295ml", price: 22 },
      { id: "v-s2", label: "Can 320ml", price: 40 },
      { id: "v-s3", label: "1.5L", price: 80 },
    ],
    trackStock: true,
    stockQty: 24,
    lowStockThreshold: 10,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-6",
    productCode: "INM-001",
    barcode: "4800194114516",
    name: "Bottled Water (500ml)",
    itemType: "packaged",
    categorySlug: "inumin",
    unit: "bottle",
    pricingMode: "fixed",
    sellingPrice: 20,
    costPrice: 10,
    variants: [],
    trackStock: true,
    stockQty: 36,
    lowStockThreshold: 12,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-7",
    productCode: "BSC-001",
    barcode: "4800010075014",
    name: "SkyFlakes Crackers (Single)",
    itemType: "packaged",
    categorySlug: "biscuits",
    unit: "pack",
    pricingMode: "fixed",
    sellingPrice: 10,
    costPrice: 7,
    variants: [],
    trackStock: true,
    stockQty: 30,
    lowStockThreshold: 10,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-8",
    productCode: "JNK-001",
    barcode: "4800016644801",
    name: "Piattos Cheese (40g)",
    itemType: "packaged",
    categorySlug: "junkfood",
    unit: "pack",
    pricingMode: "fixed",
    sellingPrice: 22,
    costPrice: 16,
    variants: [],
    trackStock: true,
    stockQty: 18,
    lowStockThreshold: 8,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-9",
    productCode: "NDL-001",
    barcode: "4807770270017",
    name: "Lucky Me! Cup Noodles (Beef)",
    itemType: "packaged",
    categorySlug: "noodles",
    unit: "cup",
    pricingMode: "fixed",
    sellingPrice: 35,
    costPrice: 24,
    variants: [],
    trackStock: true,
    stockQty: 12,
    lowStockThreshold: 6,
    imageUrl: null,
    isAvailableToday: true,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
];

interface DirectusProductRow {
  id: number | string;
  product_code: string;
  barcode?: string | null;
  name: string;
  item_type?: ProductItemType;
  category_slug: CategorySlug;
  unit: string;
  pricing_mode: "fixed" | "variants";
  selling_price: number | string;
  cost_price: number | string | null;
  variants_json: ProductVariant[] | string | null;
  track_stock: boolean | number;
  stock_qty: number | null;
  low_stock_threshold?: number | null;
  image_url?: string | null;
  is_available_today: boolean | number;
  updated_at?: string;
}

function getDirectusHeaders(): { baseUrl: string; headers: Record<string, string> } | null {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");
  if (!baseUrl) return null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.DIRECTUS_STATIC_TOKEN) {
    headers.Authorization = `Bearer ${process.env.DIRECTUS_STATIC_TOKEN}`;
  }
  return { baseUrl, headers };
}

function mapDirectusRow(row: DirectusProductRow): MenuProduct {
  let variants: ProductVariant[] = [];
  if (Array.isArray(row.variants_json)) {
    variants = row.variants_json;
  } else if (typeof row.variants_json === "string") {
    try {
      const parsed = JSON.parse(row.variants_json);
      if (Array.isArray(parsed)) variants = parsed;
    } catch {
      variants = [];
    }
  }

  const inferredType: ProductItemType =
    row.item_type === "packaged" || row.item_type === "cooked"
      ? row.item_type
      : PACKAGED_CATEGORIES.has(row.category_slug)
        ? "packaged"
        : "cooked";

  return {
    id: String(row.id),
    productCode: row.product_code,
    barcode: row.barcode ?? null,
    name: row.name,
    itemType: inferredType,
    categorySlug: row.category_slug,
    unit: row.unit || "serving",
    pricingMode: row.pricing_mode === "variants" ? "variants" : "fixed",
    sellingPrice: Number(row.selling_price ?? 0),
    costPrice:
      row.cost_price !== null && row.cost_price !== undefined
        ? Number(row.cost_price)
        : null,
    variants,
    trackStock: Boolean(row.track_stock),
    stockQty:
      row.stock_qty !== null && row.stock_qty !== undefined
        ? Number(row.stock_qty)
        : null,
    lowStockThreshold:
      row.low_stock_threshold !== null && row.low_stock_threshold !== undefined
        ? Number(row.low_stock_threshold)
        : null,
    imageUrl: row.image_url ?? null,
    isAvailableToday: Boolean(row.is_available_today),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

async function readLocalProducts(): Promise<MenuProduct[]> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as MenuProduct[];
    if (Array.isArray(parsed)) {
      return parsed.map((p) => ({
        ...p,
        barcode: p.barcode ?? null,
        itemType:
          p.itemType ??
          (PACKAGED_CATEGORIES.has(p.categorySlug) ? "packaged" : "cooked"),
        lowStockThreshold: p.lowStockThreshold ?? null,
        imageUrl: p.imageUrl ?? null,
      }));
    }
  } catch {
    await writeLocalProducts(SEED_PRODUCTS);
    return SEED_PRODUCTS;
  }
  return SEED_PRODUCTS;
}

async function writeLocalProducts(products: MenuProduct[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(products, null, 2), "utf8");
}

export async function listProducts(): Promise<{
  products: MenuProduct[];
  source: "directus" | "local";
}> {
  const cfg = getDirectusHeaders();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_products?limit=-1&sort=category_slug,name`,
        { headers: cfg.headers, cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: DirectusProductRow[] };
        return {
          products: (json.data ?? []).map(mapDirectusRow),
          source: "directus",
        };
      }
    } catch {
      // Fall through to local store
    }
  }

  const products = await readLocalProducts();
  return { products, source: "local" };
}

export async function createProduct(input: ProductInput): Promise<{
  product: MenuProduct;
  source: "directus" | "local";
}> {
  const cfg = getDirectusHeaders();
  if (cfg) {
    try {
      const res = await fetch(`${cfg.baseUrl}/items/cafeteria_products`, {
        method: "POST",
        headers: cfg.headers,
        body: JSON.stringify({
          product_code: input.productCode,
          barcode: input.barcode,
          name: input.name,
          item_type: input.itemType,
          category_slug: input.categorySlug,
          unit: input.unit,
          pricing_mode: input.pricingMode,
          selling_price: input.sellingPrice,
          cost_price: input.costPrice,
          variants_json: input.variants,
          track_stock: input.trackStock ? 1 : 0,
          stock_qty: input.trackStock ? input.stockQty : null,
          low_stock_threshold: input.trackStock ? input.lowStockThreshold : null,
          image_url: input.imageUrl,
          is_available_today: input.isAvailableToday ? 1 : 0,
        }),
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { data: DirectusProductRow };
        return { product: mapDirectusRow(json.data), source: "directus" };
      }
    } catch {
      // Fall through to local store
    }
  }

  const products = await readLocalProducts();
  const duplicate = products.some(
    (p) => p.productCode.toLowerCase() === input.productCode.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`Product code "${input.productCode}" already exists.`);
  }

  const created: MenuProduct = {
    id: `prod-${Date.now()}`,
    ...input,
    stockQty: input.trackStock ? input.stockQty : null,
    lowStockThreshold: input.trackStock ? input.lowStockThreshold : null,
    updatedAt: new Date().toISOString(),
  };

  await writeLocalProducts([created, ...products]);
  return { product: created, source: "local" };
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>
): Promise<{ product: MenuProduct; source: "directus" | "local" }> {
  const cfg = getDirectusHeaders();
  if (cfg) {
    try {
      const body: Record<string, unknown> = {};
      if (patch.productCode !== undefined) body.product_code = patch.productCode;
      if (patch.barcode !== undefined) body.barcode = patch.barcode;
      if (patch.name !== undefined) body.name = patch.name;
      if (patch.itemType !== undefined) body.item_type = patch.itemType;
      if (patch.categorySlug !== undefined) body.category_slug = patch.categorySlug;
      if (patch.unit !== undefined) body.unit = patch.unit;
      if (patch.pricingMode !== undefined) body.pricing_mode = patch.pricingMode;
      if (patch.sellingPrice !== undefined) body.selling_price = patch.sellingPrice;
      if (patch.costPrice !== undefined) body.cost_price = patch.costPrice;
      if (patch.variants !== undefined) body.variants_json = patch.variants;
      if (patch.trackStock !== undefined) body.track_stock = patch.trackStock ? 1 : 0;
      if (patch.stockQty !== undefined) body.stock_qty = patch.stockQty;
      if (patch.lowStockThreshold !== undefined) {
        body.low_stock_threshold = patch.lowStockThreshold;
      }
      if (patch.imageUrl !== undefined) body.image_url = patch.imageUrl;
      if (patch.isAvailableToday !== undefined) {
        body.is_available_today = patch.isAvailableToday ? 1 : 0;
      }

      const res = await fetch(`${cfg.baseUrl}/items/cafeteria_products/${id}`, {
        method: "PATCH",
        headers: cfg.headers,
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { data: DirectusProductRow };
        return { product: mapDirectusRow(json.data), source: "directus" };
      }
    } catch {
      // Fall through to local store
    }
  }

  const products = await readLocalProducts();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) {
    throw new Error("Product not found.");
  }

  const updated: MenuProduct = {
    ...products[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (!updated.trackStock) {
    updated.stockQty = null;
    updated.lowStockThreshold = null;
  }

  products[idx] = updated;
  await writeLocalProducts(products);
  return { product: updated, source: "local" };
}

export async function deleteProduct(id: string): Promise<{ source: "directus" | "local" }> {
  const cfg = getDirectusHeaders();
  if (cfg) {
    try {
      const res = await fetch(`${cfg.baseUrl}/items/cafeteria_products/${id}`, {
        method: "DELETE",
        headers: cfg.headers,
        cache: "no-store",
      });
      if (res.ok) {
        return { source: "directus" };
      }
    } catch {
      // Fall through to local store
    }
  }

  const products = await readLocalProducts();
  const next = products.filter((p) => p.id !== id);
  if (next.length === products.length) {
    throw new Error("Product not found.");
  }
  await writeLocalProducts(next);
  return { source: "local" };
}
