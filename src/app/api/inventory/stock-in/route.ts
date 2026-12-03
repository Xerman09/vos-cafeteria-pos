import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import { listStockMovements, recordStockIn } from "@/lib/inventory-store";

async function requireSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function GET() {
  const user = await requireSession();
  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const [{ products }, { movements, source }] = await Promise.all([
    listProducts(),
    listStockMovements(50),
  ]);

  const retailProducts = products.filter(
    (p) => p.itemType === "packaged" || p.trackStock
  );

  return NextResponse.json({
    products: retailProducts,
    movements,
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
    const productId =
      typeof body.productId === "string" ? body.productId.trim() : "";
    const qtyAdded = Math.floor(Number(body.qtyAdded));

    if (!productId) {
      return NextResponse.json(
        { message: "Please select a product." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(qtyAdded) || qtyAdded <= 0) {
      return NextResponse.json(
        { message: "Quantity to stock in must be at least 1." },
        { status: 400 }
      );
    }

    const hasUnitCost =
      body.unitCost !== null &&
      body.unitCost !== undefined &&
      body.unitCost !== "";
    const unitCost = hasUnitCost ? Number(body.unitCost) : null;
    if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) {
      return NextResponse.json(
        { message: "Unit cost must be a valid non-negative amount." },
        { status: 400 }
      );
    }

    const supplier =
      typeof body.supplier === "string" && body.supplier.trim()
        ? body.supplier.trim()
        : null;
    const referenceNo =
      typeof body.referenceNo === "string" && body.referenceNo.trim()
        ? body.referenceNo.trim()
        : null;
    const notes =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;

    const result = await recordStockIn(
      {
        productId,
        qtyAdded,
        unitCost: unitCost !== null ? Math.round(unitCost * 100) / 100 : null,
        updateProductCost: Boolean(body.updateProductCost),
        supplier,
        referenceNo,
        notes,
      },
      user
    );

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to record stock-in.";
    return NextResponse.json({ message }, { status: 400 });
  }
}
