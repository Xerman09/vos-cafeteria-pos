"use client";

import { Menu, Search } from "lucide-react";
import type { SessionUser } from "@/lib/session";

interface PosNavbarProps {
  user: SessionUser;
  pageTitle?: string;
  onMenuClick?: () => void;
}

export default function PosNavbar({
  user,
  pageTitle = "Dashboard",
  onMenuClick,
}: PosNavbarProps) {
  const initials =
    `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
    user.email.slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E4E2DC] bg-white px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile toggle + current route */}
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Toggle navigation sidebar"
            className="lg:hidden rounded-md border border-[#E4E2DC] p-1.5 text-[#141413] hover:bg-[#F6F5F1] transition-colors cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-[2px] bg-[#C84B24] shrink-0 lg:hidden"
          />
          <span className="font-mono text-xs uppercase tracking-wider text-[#6E6C66] hidden sm:inline">
            VOS POS
          </span>
          <span className="text-[#D6D3CB] hidden sm:inline">/</span>
          <span className="text-sm font-semibold text-[#141413] truncate">
            {pageTitle}
          </span>
        </div>
      </div>

      {/* Center: Quick search */}
      <div className="hidden md:flex flex-1 max-w-sm">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A8882]" />
          <input
            type="search"
            placeholder="Search order #, menu item, or staff…"
            aria-label="Search POS"
            className="w-full rounded-md border border-[#E4E2DC] bg-[#FAF9F6] py-1.5 pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] outline-none transition-colors focus:border-[#141413] focus:bg-white"
          />
        </div>
      </div>

      {/* Right: Shift status + Operator */}
      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#E4E2DC] bg-[#FAF9F6] px-2.5 py-1 font-mono text-[11px] text-[#4E4C47]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2E7D4F]" />
          SHIFT OPEN
        </span>

        <div className="flex items-center gap-2.5 pl-1">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-medium text-[#141413] leading-tight">
              {user.fullName}
            </p>
            <p className="font-mono text-[10px] uppercase text-[#6E6C66] leading-tight">
              {user.role}
            </p>
          </div>
          <div
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E4E2DC] bg-[#F6F5F1] font-mono text-xs font-semibold text-[#141413]"
          >
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}
