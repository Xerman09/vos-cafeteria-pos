"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  ReceiptText,
  UtensilsCrossed,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Loader2,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/session";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { label: "Dashboard", href: "/pos", icon: LayoutDashboard },
      { label: "POS Register", href: "/pos/register", icon: ShoppingBag },
      { label: "Orders", href: "/pos/orders", icon: ReceiptText },
    ],
  },
  {
    title: "Catalog & Stock",
    items: [
      { label: "Menu Items", href: "/pos/menu", icon: UtensilsCrossed },
      { label: "Inventory", href: "/pos/inventory", icon: Package },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Reports", href: "/pos/reports", icon: BarChart3 },
      { label: "Settings", href: "/pos/settings", icon: Settings },
    ],
  },
];

interface PosSidebarProps {
  user: SessionUser;
  open: boolean;
  onClose: () => void;
}

export default function PosSidebar({ user, open, onClose }: PosSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#141413]/40 lg:hidden"
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#E4E2DC] bg-white transition-transform duration-150 ease-out lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 border-b border-[#E4E2DC] px-5 flex items-center justify-between shrink-0">
          <Link href="/pos" className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#C84B24]"
            />
            <span className="font-mono text-xs font-semibold tracking-wider uppercase text-[#141413]">
              VOS / Cafeteria
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden rounded p-1 text-[#6E6C66] hover:bg-[#F6F5F1] hover:text-[#141413] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2.5 mb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#8A8882]">
                {group.title}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/pos"
                      ? pathname === "/pos"
                      : pathname.startsWith(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? "bg-[#141413] text-white"
                            : "text-[#4E4C47] hover:bg-[#F6F5F1] hover:text-[#141413]"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-white" : "text-[#6E6C66]"
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Logout Section */}
        <div className="border-t border-[#E4E2DC] p-3 shrink-0 space-y-2.5">
          <div className="px-2">
            <p className="text-xs font-medium text-[#141413] truncate">
              {user.fullName}
            </p>
            <p className="font-mono text-[11px] text-[#6E6C66] truncate">
              {user.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4E2DC] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141413] hover:border-[#D6D3CB] hover:bg-[#F1EFE9] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loggingOut ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Logging out…</span>
              </>
            ) : (
              <>
                <LogOut className="h-3.5 w-3.5 text-[#6E6C66]" />
                <span>Log out</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
