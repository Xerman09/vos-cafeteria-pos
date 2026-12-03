import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import {
  copyDailyMenuFromDate,
  listDailyMenuByDate,
  listDailyMenuByRange,
  upsertDailyMenuItem,
} from "@/lib/daily-menu-store";
import { MEAL_PERIODS, type MealPeriod } from "@/lib/daily-menu-types";

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

const VALID_PERIODS = new Set<string>(MEAL_PERIODS.map((p) => p.value));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(request: Request) {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  if (startDate && endDate && DATE_RE.test(startDate) && DATE_RE.test(endDate)) {
    const [{ items, source }, { products }] = await Promise.all([
      listDailyMenuByRange(startDate, endDate),
      listProducts(),
    ]);
    return NextResponse.json({
      startDate,
      endDate,
      items,
      products,
      source,
    });
  }

  const requestedDate = searchParams.get("date") || todayISO();
  const menuDate = DATE_RE.test(requestedDate) ? requestedDate : todayISO();

  const [{ items, source }, { products }] = await Promise.all([
    listDailyMenuByDate(menuDate),
    listProducts(),
  ]);

  return NextResponse.json({
    date: menuDate,
    items,
    products,
    source,
  });
}

export async function POST(request: Request) {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;

    // Copy schedule from another date
    if (body.action === "copy") {
      const fromDate = typeof body.fromDate === "string" ? body.fromDate : "";
      const toDate = typeof body.toDate === "string" ? body.toDate : "";
      if (!DATE_RE.test(fromDate) || !DATE_RE.test(toDate)) {
        return NextResponse.json(
          { message: "Valid source and target dates (YYYY-MM-DD) are required." },
          { status: 400 }
        );
      }
      const result = await copyDailyMenuFromDate(fromDate, toDate, user);
      return NextResponse.json(result, { status: 201 });
    }

    const menuDate =
      typeof body.menuDate === "string" && DATE_RE.test(body.menuDate)
        ? body.menuDate
        : "";
    const mealPeriod =
      typeof body.mealPeriod === "string" && VALID_PERIODS.has(body.mealPeriod)
        ? (body.mealPeriod as MealPeriod)
        : "all_day";
    const productId =
      typeof body.productId === "string" ? body.productId.trim() : "";
    const plannedServings = Math.floor(Number(body.plannedServings));
    const notes =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;

    if (!menuDate) {
      return NextResponse.json(
        { message: "Please select a valid date (YYYY-MM-DD)." },
        { status: 400 }
      );
    }
    if (!productId) {
      return NextResponse.json(
        { message: "Please select a meal/dish." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(plannedServings) || plannedServings < 1) {
      return NextResponse.json(
        { message: "Planned servings must be at least 1." },
        { status: 400 }
      );
    }

    const result = await upsertDailyMenuItem(
      {
        menuDate,
        mealPeriod,
        productId,
        plannedServings,
        notes,
        isActive: body.isActive !== false,
      },
      user
    );

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save daily meal.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
