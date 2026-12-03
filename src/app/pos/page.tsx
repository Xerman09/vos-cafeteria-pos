import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import PosShell from "@/components/PosShell";
import PosDashboard from "@/components/PosDashboard";

async function PosSessionView() {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  return (
    <PosShell user={user} pageTitle="Dashboard">
      <PosDashboard user={user} />
    </PosShell>
  );
}

function PosLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6F5F1] px-6 py-12">
      <span className="font-mono text-xs text-[#6E6C66]">
        Loading session…
      </span>
    </div>
  );
}

export default function PosPage() {
  return (
    <Suspense fallback={<PosLoadingFallback />}>
      <PosSessionView />
    </Suspense>
  );
}
