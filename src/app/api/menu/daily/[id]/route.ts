import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import {
  deleteDailyMenuItem,
  updateDailyMenuItem,
} from "@/lib/daily-menu-store";
import { MEAL_PERIODS, type MealPeriod } from "@/lib/daily-menu-types";

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

const VALID_PERIODS = new Set<string>(MEAL_PERIODS.map((p) => p.value));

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
    const patch: {
      plannedServings?: number;
      addBatch?: number;
      mealPeriod?: MealPeriod;
      isActive?: boolean;
      notes?: string | null;
    } = {};

    if (body.plannedServings !== undefined) {
      const val = Math.floor(Number(body.plannedServings));
      if (!Number.isFinite(val) || val < 0) {
        return NextResponse.json(
          { message: "Planned servings must be 0 or greater." },
          { status: 400 }
        );
      }
      patch.plannedServings = val;
    }

    if (body.addBatch !== undefined) {
      const val = Math.floor(Number(body.addBatch));
      if (!Number.isFinite(val) || val <= 0) {
        return NextResponse.json(
          { message: "Batch servings to add must be at least 1." },
          { status: 400 }
        );
      }
      patch.addBatch = val;
    }

    if (typeof body.mealPeriod === "string" && VALID_PERIODS.has(body.mealPeriod)) {
      patch.mealPeriod = body.mealPeriod as MealPeriod;
    }

    if (typeof body.isActive === "boolean") {
      patch.isActive = body.isActive;
    }

    if (body.notes !== undefined) {
      patch.notes =
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : null;
    }

    const result = await updateDailyMenuItem(id, patch, user);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update daily meal.";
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
    const result = await deleteDailyMenuItem(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to remove daily meal.";
    return NextResponse.json({ message }, { status: 404 });
  }
}
