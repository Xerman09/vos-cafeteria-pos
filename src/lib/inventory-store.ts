import { promises as fs } from "fs";
import path from "path";
import type { SessionUser } from "@/lib/session";
import type { MenuProduct } from "@/lib/menu-types";
import { listProducts, updateProduct } from "@/lib/menu-store";
import type {
  StockInInput,
  StockMovement,
  StockMovementType,
} from "@/lib/inventory-types";

const LOCAL_MOVEMENTS_PATH = path.join(
  process.cwd(),
  "data",
  "cafeteria-stock-movements.json"
);

interface DirectusMovementRow {
  id: number | string;
  product_id: string;
  product_code: string;
  product_name: string;
  unit: string;
  movement_type: StockMovementType;
  qty_change: number;
  qty_before: number;
  qty_after: number;
  unit_cost: number | string | null;
  total_cost: number | string | null;
  supplier: string | null;
  reference_no: string | null;
  notes: string | null;
  recorded_by_id: number | null;
  recorded_by_name: string;
  created_at: string;
}

function getDirectusConfig(): {
  baseUrl: string;
  headers: Record<string, string>;
} | null {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(
    /\/+$/,
    ""
  );
  if (!baseUrl) return null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.DIRECTUS_STATIC_TOKEN) {
    headers.Authorization = `Bearer ${process.env.DIRECTUS_STATIC_TOKEN}`;
  }
  return { baseUrl, headers };
}

function mapDirectusRow(row: DirectusMovementRow): StockMovement {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    productCode: row.product_code,
    productName: row.product_name,
    unit: row.unit || "pc",
    movementType: row.movement_type || "stock_in",
    qtyChange: Number(row.qty_change),
    qtyBefore: Number(row.qty_before),
    qtyAfter: Number(row.qty_after),
    unitCost:
      row.unit_cost !== null && row.unit_cost !== undefined
        ? Number(row.unit_cost)
        : null,
    totalCost:
      row.total_cost !== null && row.total_cost !== undefined
        ? Number(row.total_cost)
        : null,
    supplier: row.supplier ?? null,
    referenceNo: row.reference_no ?? null,
    notes: row.notes ?? null,
    recordedById:
      row.recorded_by_id !== null && row.recorded_by_id !== undefined
        ? Number(row.recorded_by_id)
        : null,
    recordedByName: row.recorded_by_name || "Staff",
    createdAt: row.created_at || new Date().toISOString(),
  };
}

async function readLocalMovements(): Promise<StockMovement[]> {
  try {
    const raw = await fs.readFile(LOCAL_MOVEMENTS_PATH, "utf8");
    const parsed = JSON.parse(raw) as StockMovement[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return [];
  }
  return [];
}

async function writeLocalMovements(movements: StockMovement[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_MOVEMENTS_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_MOVEMENTS_PATH,
    JSON.stringify(movements, null, 2),
    "utf8"
  );
}

export async function listStockMovements(limit = 50): Promise<{
  movements: StockMovement[];
  source: "directus" | "local";
}> {
  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_stock_movements?limit=${limit}&sort=-created_at`,
        { headers: cfg.headers, cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: DirectusMovementRow[] };
        return {
          movements: (json.data ?? []).map(mapDirectusRow),
          source: "directus",
        };
      }
    } catch {
      // Fall through to local store
    }
  }

  const movements = await readLocalMovements();
  return { movements: movements.slice(0, limit), source: "local" };
}

export async function recordStockIn(
  input: StockInInput,
  user: SessionUser
): Promise<{
  product: MenuProduct;
  movement: StockMovement;
  source: "directus" | "local";
}> {
  const { products } = await listProducts();
  const target = products.find((p) => p.id === input.productId);
  if (!target) {
    throw new Error("Selected product was not found.");
  }

  const qtyBefore = target.stockQty ?? 0;
  const qtyAfter = qtyBefore + input.qtyAdded;
  const effectiveUnitCost =
    input.unitCost !== null ? input.unitCost : target.costPrice;
  const totalCost =
    effectiveUnitCost !== null
      ? Math.round(effectiveUnitCost * input.qtyAdded * 100) / 100
      : null;

  // Update the product's stock quantity (and optionally its unit cost + availability)
  const { product: updatedProduct } = await updateProduct(target.id, {
    trackStock: true,
    stockQty: qtyAfter,
    ...(input.updateProductCost && input.unitCost !== null
      ? { costPrice: input.unitCost }
      : {}),
    ...(qtyBefore <= 0 && qtyAfter > 0 ? { isAvailableToday: true } : {}),
  });

  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_stock_movements`,
        {
          method: "POST",
          headers: cfg.headers,
          body: JSON.stringify({
            product_id: target.id,
            product_code: target.productCode,
            product_name: target.name,
            unit: target.unit,
            movement_type: "stock_in",
            qty_change: input.qtyAdded,
            qty_before: qtyBefore,
            qty_after: qtyAfter,
            unit_cost: effectiveUnitCost,
            total_cost: totalCost,
            supplier: input.supplier,
            reference_no: input.referenceNo,
            notes: input.notes,
            recorded_by_id: user.userId,
            recorded_by_name: user.fullName,
          }),
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = (await res.json()) as { data: DirectusMovementRow };
        return {
          product: updatedProduct,
          movement: mapDirectusRow(json.data),
          source: "directus",
        };
      }
    } catch {
      // Fall through to local store
    }
  }

  const movement: StockMovement = {
    id: `mov-${Date.now()}`,
    productId: target.id,
    productCode: target.productCode,
    productName: target.name,
    unit: target.unit,
    movementType: "stock_in",
    qtyChange: input.qtyAdded,
    qtyBefore,
    qtyAfter,
    unitCost: effectiveUnitCost,
    totalCost,
    supplier: input.supplier,
    referenceNo: input.referenceNo,
    notes: input.notes,
    recordedById: user.userId,
    recordedByName: user.fullName,
    createdAt: new Date().toISOString(),
  };

  const existing = await readLocalMovements();
  await writeLocalMovements([movement, ...existing]);

  return {
    product: updatedProduct,
    movement,
    source: "local",
  };
}
