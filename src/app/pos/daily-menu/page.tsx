import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import { listDailyMenuByDate } from "@/lib/daily-menu-store";
import PosShell from "@/components/PosShell";
import DailyMenuManager from "@/components/DailyMenuManager";

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function DailyMenuPageContent() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  const today = getTodayISO();
  const [{ items, source }, { products }] = await Promise.all([
    listDailyMenuByDate(today),
    listProducts(),
  ]);

  return (
    <PosShell user={user} pageTitle="Daily Menu">
      <DailyMenuManager
        initialDate={today}
        initialItems={items}
        products={products}
        initialSource={source}
      />
    </PosShell>
  );
}

function DailyMenuFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F5F1] px-6 py-12">
      <span className="font-mono text-xs text-[#6E6C66]">
        Loading daily menu…
      </span>
    </div>
  );
}

export default function DailyMenuPage() {
  return (
    <Suspense fallback={<DailyMenuFallback />}>
      <DailyMenuPageContent />
    </Suspense>
  );
}
