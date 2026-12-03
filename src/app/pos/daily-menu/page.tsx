import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { listProducts } from "@/lib/menu-store";
import { listDailyMenuByRange } from "@/lib/daily-menu-store";
import PosShell from "@/components/PosShell";
import DailyMenuManager from "@/components/DailyMenuManager";

function formatISODate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getWeekBounds(today: Date): {
  todayISO: string;
  weekStartISO: string;
  weekEndISO: string;
} {
  const todayISO = formatISODate(today);
  const day = today.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diffToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

  return {
    todayISO,
    weekStartISO: formatISODate(monday),
    weekEndISO: formatISODate(sunday),
  };
}

async function DailyMenuPageContent() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  const { todayISO, weekStartISO, weekEndISO } = getWeekBounds(new Date());
  const [{ items, source }, { products }] = await Promise.all([
    listDailyMenuByRange(weekStartISO, weekEndISO),
    listProducts(),
  ]);

  return (
    <PosShell user={user} pageTitle="Weekly Meal Planner" wide>
      <DailyMenuManager
        todayISO={todayISO}
        initialWeekStart={weekStartISO}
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
        Loading weekly meal planner…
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
