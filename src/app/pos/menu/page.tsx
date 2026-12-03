import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import PosShell from "@/components/PosShell";
import MenuManager from "@/components/MenuManager";

async function MenuPageContent() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  const { products, source } = await listProducts();

  return (
    <PosShell user={user} pageTitle="Menu Items">
      <MenuManager initialProducts={products} initialSource={source} />
    </PosShell>
  );
}

function MenuLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F5F1] px-6 py-12">
      <span className="font-mono text-xs text-[#6E6C66]">
        Loading menu catalog…
      </span>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<MenuLoadingFallback />}>
      <MenuPageContent />
    </Suspense>
  );
}
