import { promises as fs } from "fs";
import path from "path";
import type { SessionUser } from "@/lib/session";
import type { CategorySlug } from "@/lib/menu-types";
import { listProducts } from "@/lib/menu-store";
import type {
  DailyMenuInput,
  DailyMenuItem,
  MealPeriod,
} from "@/lib/daily-menu-types";

const LOCAL_DAILY_MENU_PATH = path.join(
  process.cwd(),
  "data",
  "cafeteria-daily-menu.json"
);

interface DirectusDailyMenuRow {
  id: number | string;
  menu_date: string;
  meal_period: MealPeriod;
  product_id: string;
  product_code: string;
  product_name: string;
  category_slug: CategorySlug;
  unit: string;
  planned_servings: number;
  sold_servings: number;
  remaining_servings: number;
  is_active: boolean | number;
  notes: string | null;
  updated_by_name: string | null;
  updated_at?: string;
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

function mapDirectusRow(
  row: DirectusDailyMenuRow,
  imageMap: Map<string, string | null>
): DailyMenuItem {
  const planned = Number(row.planned_servings ?? 0);
  const sold = Number(row.sold_servings ?? 0);
  const remaining =
    row.remaining_servings !== undefined && row.remaining_servings !== null
      ? Number(row.remaining_servings)
      : Math.max(0, planned - sold);

  return {
    id: String(row.id),
    menuDate: String(row.menu_date).slice(0, 10),
    mealPeriod: row.meal_period || "all_day",
    productId: String(row.product_id),
    productCode: row.product_code,
    productName: row.product_name,
    categorySlug: row.category_slug,
    unit: row.unit || "serving",
    imageUrl: imageMap.get(String(row.product_id)) ?? null,
    plannedServings: planned,
    soldServings: sold,
    remainingServings: remaining,
    isActive: Boolean(row.is_active),
    notes: row.notes ?? null,
    updatedByName: row.updated_by_name ?? null,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

async function readLocalAll(): Promise<DailyMenuItem[]> {
  try {
    const raw = await fs.readFile(LOCAL_DAILY_MENU_PATH, "utf8");
    const parsed = JSON.parse(raw) as DailyMenuItem[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return [];
  }
  return [];
}

async function writeLocalAll(items: DailyMenuItem[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DAILY_MENU_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_DAILY_MENU_PATH,
    JSON.stringify(items, null, 2),
    "utf8"
  );
}

export async function listDailyMenuByDate(menuDate: string): Promise<{
  items: DailyMenuItem[];
  source: "directus" | "local";
}> {
  const { products } = await listProducts();
  const imageMap = new Map<string, string | null>(
    products.map((p) => [p.id, p.imageUrl])
  );

  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const params = new URLSearchParams({
        "filter[menu_date][_eq]": menuDate,
        limit: "-1",
        sort: "meal_period,product_name",
      });
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_daily_menu?${params.toString()}`,
        { headers: cfg.headers, cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: DirectusDailyMenuRow[] };
        return {
          items: (json.data ?? []).map((r) => mapDirectusRow(r, imageMap)),
          source: "directus",
        };
      }
    } catch {
      // Fall through to local store
    }
  }

  const all = await readLocalAll();
  const items = all
    .filter((i) => i.menuDate === menuDate)
    .map((i) => ({ ...i, imageUrl: imageMap.get(i.productId) ?? i.imageUrl ?? null }));
  return { items, source: "local" };
}

export async function listDailyMenuByRange(
  startDate: string,
  endDate: string
): Promise<{
  items: DailyMenuItem[];
  source: "directus" | "local";
}> {
  const { products } = await listProducts();
  const imageMap = new Map<string, string | null>(
    products.map((p) => [p.id, p.imageUrl])
  );

  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const params = new URLSearchParams({
        "filter[menu_date][_gte]": startDate,
        "filter[menu_date][_lte]": endDate,
        limit: "-1",
        sort: "menu_date,meal_period,product_name",
      });
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_daily_menu?${params.toString()}`,
        { headers: cfg.headers, cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: DirectusDailyMenuRow[] };
        return {
          items: (json.data ?? []).map((r) => mapDirectusRow(r, imageMap)),
          source: "directus",
        };
      }
    } catch {
      // Fall through to local store
    }
  }

  const all = await readLocalAll();
  const items = all
    .filter((i) => i.menuDate >= startDate && i.menuDate <= endDate)
    .map((i) => ({ ...i, imageUrl: imageMap.get(i.productId) ?? i.imageUrl ?? null }));
  return { items, source: "local" };
}

export async function upsertDailyMenuItem(
  input: DailyMenuInput,
  user: SessionUser
): Promise<{ item: DailyMenuItem; source: "directus" | "local" }> {
  const { products } = await listProducts();
  const product = products.find((p) => p.id === input.productId);
  if (!product) {
    throw new Error("Selected product was not found.");
  }

  const imageMap = new Map<string, string | null>([
    [product.id, product.imageUrl],
  ]);

  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      // Check if an entry already exists for (menu_date, product_id, meal_period)
      const params = new URLSearchParams({
        "filter[menu_date][_eq]": input.menuDate,
        "filter[product_id][_eq]": product.id,
        "filter[meal_period][_eq]": input.mealPeriod,
        limit: "1",
      });
      const existingRes = await fetch(
        `${cfg.baseUrl}/items/cafeteria_daily_menu?${params.toString()}`,
        { headers: cfg.headers, cache: "no-store" }
      );

      if (existingRes.ok) {
        const existingJson = (await existingRes.json()) as {
          data?: DirectusDailyMenuRow[];
        };
        const existingRow = existingJson.data?.[0];

        if (existingRow) {
          const sold = Number(existingRow.sold_servings ?? 0);
          const remaining = Math.max(0, input.plannedServings - sold);
          const patchRes = await fetch(
            `${cfg.baseUrl}/items/cafeteria_daily_menu/${existingRow.id}`,
            {
              method: "PATCH",
              headers: cfg.headers,
              body: JSON.stringify({
                planned_servings: input.plannedServings,
                remaining_servings: remaining,
                is_active:
                  input.isActive !== undefined
                    ? input.isActive
                      ? 1
                      : 0
                    : remaining > 0
                      ? 1
                      : 0,
                notes: input.notes,
                updated_by_name: user.fullName,
              }),
              cache: "no-store",
            }
          );
          if (patchRes.ok) {
            const patched = (await patchRes.json()) as {
              data: DirectusDailyMenuRow;
            };
            return {
              item: mapDirectusRow(patched.data, imageMap),
              source: "directus",
            };
          }
        } else {
          const postRes = await fetch(
            `${cfg.baseUrl}/items/cafeteria_daily_menu`,
            {
              method: "POST",
              headers: cfg.headers,
              body: JSON.stringify({
                menu_date: input.menuDate,
                meal_period: input.mealPeriod,
                product_id: product.id,
                product_code: product.productCode,
                product_name: product.name,
                category_slug: product.categorySlug,
                unit: product.unit,
                planned_servings: input.plannedServings,
                sold_servings: 0,
                remaining_servings: input.plannedServings,
                is_active: input.isActive === false ? 0 : 1,
                notes: input.notes,
                updated_by_name: user.fullName,
              }),
              cache: "no-store",
            }
          );
          if (postRes.ok) {
            const created = (await postRes.json()) as {
              data: DirectusDailyMenuRow;
            };
            return {
              item: mapDirectusRow(created.data, imageMap),
              source: "directus",
            };
          }
        }
      }
    } catch {
      // Fall through to local store
    }
  }

  const all = await readLocalAll();
  const idx = all.findIndex(
    (i) =>
      i.menuDate === input.menuDate &&
      i.productId === product.id &&
      i.mealPeriod === input.mealPeriod
  );

  if (idx !== -1) {
    const prev = all[idx];
    const remaining = Math.max(0, input.plannedServings - prev.soldServings);
    const updated: DailyMenuItem = {
      ...prev,
      plannedServings: input.plannedServings,
      remainingServings: remaining,
      isActive: input.isActive !== undefined ? input.isActive : remaining > 0,
      notes: input.notes,
      updatedByName: user.fullName,
      updatedAt: new Date().toISOString(),
    };
    all[idx] = updated;
    await writeLocalAll(all);
    return { item: updated, source: "local" };
  }

  const created: DailyMenuItem = {
    id: `dm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    menuDate: input.menuDate,
    mealPeriod: input.mealPeriod,
    productId: product.id,
    productCode: product.productCode,
    productName: product.name,
    categorySlug: product.categorySlug,
    unit: product.unit,
    imageUrl: product.imageUrl,
    plannedServings: input.plannedServings,
    soldServings: 0,
    remainingServings: input.plannedServings,
    isActive: input.isActive !== false,
    notes: input.notes,
    updatedByName: user.fullName,
    updatedAt: new Date().toISOString(),
  };

  await writeLocalAll([created, ...all]);
  return { item: created, source: "local" };
}

export async function updateDailyMenuItem(
  id: string,
  patch: {
    plannedServings?: number;
    addBatch?: number;
    mealPeriod?: MealPeriod;
    isActive?: boolean;
    notes?: string | null;
  },
  user: SessionUser
): Promise<{ item: DailyMenuItem; source: "directus" | "local" }> {
  const { products } = await listProducts();
  const imageMap = new Map<string, string | null>(
    products.map((p) => [p.id, p.imageUrl])
  );

  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const getRes = await fetch(
        `${cfg.baseUrl}/items/cafeteria_daily_menu/${id}`,
        { headers: cfg.headers, cache: "no-store" }
      );
      if (getRes.ok) {
        const currentJson = (await getRes.json()) as {
          data: DirectusDailyMenuRow;
        };
        const current = currentJson.data;
        const sold = Number(current.sold_servings ?? 0);
        let planned = Number(current.planned_servings ?? 0);

        if (patch.plannedServings !== undefined) {
          planned = Math.max(0, patch.plannedServings);
        } else if (patch.addBatch !== undefined) {
          planned = Math.max(0, planned + patch.addBatch);
        }

        const remaining = Math.max(0, planned - sold);
        const nextActive =
          patch.isActive !== undefined
            ? patch.isActive
            : patch.addBatch && patch.addBatch > 0
              ? true
              : Boolean(current.is_active);

        const body: Record<string, unknown> = {
          planned_servings: planned,
          remaining_servings: remaining,
          is_active: nextActive ? 1 : 0,
          updated_by_name: user.fullName,
        };
        if (patch.mealPeriod !== undefined) body.meal_period = patch.mealPeriod;
        if (patch.notes !== undefined) body.notes = patch.notes;

        const patchRes = await fetch(
          `${cfg.baseUrl}/items/cafeteria_daily_menu/${id}`,
          {
            method: "PATCH",
            headers: cfg.headers,
            body: JSON.stringify(body),
            cache: "no-store",
          }
        );
        if (patchRes.ok) {
          const updatedJson = (await patchRes.json()) as {
            data: DirectusDailyMenuRow;
          };
          return {
            item: mapDirectusRow(updatedJson.data, imageMap),
            source: "directus",
          };
        }
      }
    } catch {
      // Fall through to local store
    }
  }

  const all = await readLocalAll();
  const idx = all.findIndex((i) => i.id === id);
  if (idx === -1) {
    throw new Error("Daily menu item not found.");
  }

  const current = all[idx];
  let planned = current.plannedServings;
  if (patch.plannedServings !== undefined) {
    planned = Math.max(0, patch.plannedServings);
  } else if (patch.addBatch !== undefined) {
    planned = Math.max(0, planned + patch.addBatch);
  }

  const remaining = Math.max(0, planned - current.soldServings);
  const nextActive =
    patch.isActive !== undefined
      ? patch.isActive
      : patch.addBatch && patch.addBatch > 0
        ? true
        : current.isActive;

  const updated: DailyMenuItem = {
    ...current,
    mealPeriod: patch.mealPeriod ?? current.mealPeriod,
    plannedServings: planned,
    remainingServings: remaining,
    isActive: nextActive,
    notes: patch.notes !== undefined ? patch.notes : current.notes,
    updatedByName: user.fullName,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = updated;
  await writeLocalAll(all);
  return { item: updated, source: "local" };
}

export async function deleteDailyMenuItem(
  id: string
): Promise<{ source: "directus" | "local" }> {
  const cfg = getDirectusConfig();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.baseUrl}/items/cafeteria_daily_menu/${id}`,
        {
          method: "DELETE",
          headers: cfg.headers,
          cache: "no-store",
        }
      );
      if (res.ok) return { source: "directus" };
    } catch {
      // Fall through to local store
    }
  }

  const all = await readLocalAll();
  const next = all.filter((i) => i.id !== id);
  if (next.length === all.length) {
    throw new Error("Daily menu item not found.");
  }
  await writeLocalAll(next);
  return { source: "local" };
}

export async function copyDailyMenuFromDate(
  fromDate: string,
  toDate: string,
  user: SessionUser
): Promise<{ items: DailyMenuItem[]; copiedCount: number; source: "directus" | "local" }> {
  const { items: sourceItems } = await listDailyMenuByDate(fromDate);
  if (sourceItems.length === 0) {
    throw new Error(`No meals were scheduled on ${fromDate}.`);
  }

  let latestSource: "directus" | "local" = "local";
  for (const src of sourceItems) {
    const res = await upsertDailyMenuItem(
      {
        menuDate: toDate,
        mealPeriod: src.mealPeriod,
        productId: src.productId,
        plannedServings: src.plannedServings,
        notes: src.notes,
        isActive: true,
      },
      user
    );
    latestSource = res.source;
  }

  const { items } = await listDailyMenuByDate(toDate);
  return { items, copiedCount: sourceItems.length, source: latestSource };
}
