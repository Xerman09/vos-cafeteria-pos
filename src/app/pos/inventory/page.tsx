import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import { listStockMovements } from "@/lib/inventory-store";
import PosShell from "@/components/PosShell";
import InventoryManager from "@/components/InventoryManager";

async function InventoryPageContent() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  const [{ products }, { movements, source }] = await Promise.all([
    listProducts(),
    listStockMovements(50),
  ]);

  const retailProducts = products.filter(
    (p) => p.itemType === "packaged" || p.trackStock
  );

  return (
    <PosShell user={user} pageTitle="Inventory">
      <InventoryManager
        initialProducts={retailProducts}
        initialMovements={movements}
        initialSource={source}
      />
    </PosShell>
  );
}

function InventoryLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F5F1] px-6 py-12">
      <span className="font-mono text-xs text-[#6E6C66]">
        Loading inventory…
      </span>
    </div>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<InventoryLoadingFallback />}>
      <InventoryPageContent />
    </Suspense>
  );
}
