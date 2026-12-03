import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import PosHeader from "@/components/PosHeader";

async function PosSessionView() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = token ? verifySessionToken(token) : null;

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <PosHeader user={user} />

      <main className="flex-1 mx-auto w-full max-w-5xl px-6 sm:px-8 py-10">
        <div className="rounded-lg border border-[#E4E2DC] bg-white p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
            Active Session
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#141413]">
            {user.fullName}
          </h1>

          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#E4E2DC] pt-5 text-sm">
            <div>
              <dt className="text-xs text-[#6E6C66]">Email</dt>
              <dd className="mt-0.5 font-medium text-[#141413]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E6C66]">Role</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-[#141413]">
                {user.role}
                {user.isAdmin ? " (Admin)" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E6C66]">User ID</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-[#141413]">
                #{user.userId}
              </dd>
            </div>
          </dl>
        </div>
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
