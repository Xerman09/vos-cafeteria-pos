"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/session";

export default function PosHeader({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="h-14 border-b border-[#E4E2DC] bg-white px-6 sm:px-8 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#C84B24]"
        />
        <span className="font-mono text-xs font-semibold tracking-wider uppercase text-[#141413]">
          VOS / Cafeteria POS
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="text-xs font-medium text-[#141413] leading-tight">
            {user.fullName}
          </p>
          <p className="font-mono text-[11px] text-[#6E6C66] leading-tight">
            {user.role}
            {user.position ? ` · ${user.position}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="rounded-md border border-[#D6D3CB] bg-[#F6F5F1] px-3 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#ECEAE3] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </header>
  );
}
