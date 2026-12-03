import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import PosNavbar from "@/components/PosNavbar";
import PosDashboard from "@/components/PosDashboard";

async function PosSessionView() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <PosNavbar user={user} pageTitle="Dashboard" />
      <main className="flex-1 mx-auto w-full max-w-6xl px-6 sm:px-8 py-8">
        <PosDashboard user={user} />
      </main>
    </>
  );
}

function PosLoadingFallback() {
  return (
    <div className="flex-1 flex items-center justify-center px-6 py-12">
      <span className="font-mono text-xs text-[#6E6C66]">
        Loading session…
      </span>
    </div>
  );
}

export default function PosPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#141413]">
      <Suspense fallback={<PosLoadingFallback />}>
        <PosSessionView />
      </Suspense>
    </div>
  );
}
