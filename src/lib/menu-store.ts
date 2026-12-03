import { promises as fs } from "fs";
import path from "path";
import type {
  CategorySlug,
  MenuProduct,
  ProductInput,
  ProductVariant,
} from "@/lib/menu-types";

const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "cafeteria-menu.json");

const SEED_PRODUCTS: MenuProduct[] = [
  {
    id: "prod-1",
    productCode: "ULM-001",
    name: "Pork Adobo",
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
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-2",
    productCode: "ULM-002",
    name: "Pork Sinigang",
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
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-3",
    productCode: "ULM-003",
    name: "Ginisang Munggo",
    categorySlug: "ulam",
    unit: "serving",
    pricingMode: "variants",
    sellingPrice: 30,
    costPrice: 15,
    variants: [
      { id: "v-5", label: "Half", price: 30 },
      { id: "v-6", label: "Whole", price: 50 },
    ],
    trackStock: false,
    stockQty: null,
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-4",
    productCode: "SLG-001",
    name: "Beef Tapa Silog",
    categorySlug: "silog",
    unit: "plate",
    pricingMode: "fixed",
    sellingPrice: 115,
    costPrice: 68,
    variants: [],
    trackStock: false,
    stockQty: null,
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-5",
    productCode: "KNN-001",
    name: "Plain Rice",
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
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-6",
    productCode: "MRN-001",
    name: "Turon w/ Langka",
    categorySlug: "merienda",
    unit: "pc",
    pricingMode: "fixed",
    sellingPrice: 20,
    costPrice: 10,
    variants: [],
    trackStock: true,
    stockQty: 24,
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-7",
    productCode: "INM-001",
    name: "Bottled Water (500ml)",
    categorySlug: "inumin",
    unit: "bottle",
    pricingMode: "fixed",
    sellingPrice: 20,
    costPrice: 10,
    variants: [],
    trackStock: true,
    stockQty: 36,
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
  {
    id: "prod-8",
    productCode: "ADD-001",
    name: "Takeout Microwaveable Box",
    categorySlug: "addons",
    unit: "pc",
    pricingMode: "fixed",
    sellingPrice: 10,
    costPrice: 5,
    variants: [],
    trackStock: true,
    stockQty: 80,
    isAvailableToday: true,
    imageUrl: null,
    updatedAt: "2026-12-03T06:00:00.000Z",
  },
];

interface DirectusProductRow {
  id: number | string;
  product_code: string;
  name: string;
  category_slug: CategorySlug;
  unit: string;
  pricing_mode: "fixed" | "variants";
  selling_price: number | string;
  cost_price: number | string | null;
  variants_json: ProductVariant[] | string | null;
  track_stock: boolean | number;
  stock_qty: number | null;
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

  return {
    id: String(row.id),
    productCode: row.product_code,
    name: row.name,
    categorySlug: row.category_slug,
    unit: row.unit || "serving",
    pricingMode: row.pricing_mode === "variants" ? "variants" : "fixed",
    sellingPrice: Number(row.selling_price ?? 0),
    costPrice: row.cost_price !== null && row.cost_price !== undefined ? Number(row.cost_price) : null,
    variants,
    trackStock: Boolean(row.track_stock),
    stockQty: row.stock_qty !== null && row.stock_qty !== undefined ? Number(row.stock_qty) : null,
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
      return parsed.map((p) => ({ ...p, imageUrl: p.imageUrl ?? null }));
    }
  } catch {
    // Initialize with PH karinderya seed data on first run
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
          name: input.name,
          category_slug: input.categorySlug,
          unit: input.unit,
          pricing_mode: input.pricingMode,
          selling_price: input.sellingPrice,
          cost_price: input.costPrice,
          variants_json: input.variants,
          track_stock: input.trackStock ? 1 : 0,
          stock_qty: input.trackStock ? input.stockQty : null,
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
      if (patch.name !== undefined) body.name = patch.name;
      if (patch.categorySlug !== undefined) body.category_slug = patch.categorySlug;
      if (patch.unit !== undefined) body.unit = patch.unit;
      if (patch.pricingMode !== undefined) body.pricing_mode = patch.pricingMode;
      if (patch.sellingPrice !== undefined) body.selling_price = patch.sellingPrice;
      if (patch.costPrice !== undefined) body.cost_price = patch.costPrice;
      if (patch.variants !== undefined) body.variants_json = patch.variants;
      if (patch.trackStock !== undefined) body.track_stock = patch.trackStock ? 1 : 0;
      if (patch.stockQty !== undefined) body.stock_qty = patch.stockQty;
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
