"use client";

import { useState } from "react";
import type { SessionUser } from "@/lib/session";
import PosSidebar from "@/components/PosSidebar";
import PosNavbar from "@/components/PosNavbar";

interface PosShellProps {
  user: SessionUser;
  pageTitle?: string;
  children: React.ReactNode;
}

export default function PosShell({
  user,
  pageTitle = "Dashboard",
  children,
}: PosShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F6F5F1] text-[#141413]">
      <PosSidebar
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <PosNavbar
          user={user}
          pageTitle={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
