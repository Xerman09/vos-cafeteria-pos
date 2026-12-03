"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Trash2,
  X,
  Loader2,
  Image as ImageIcon,
} from "lucide-react";
import { MENU_CATEGORIES, type MenuProduct } from "@/lib/menu-types";
import {
  MEAL_PERIODS,
  type DailyMenuItem,
  type MealPeriod,
} from "@/lib/daily-menu-types";

interface DailyMenuManagerProps {
  initialDate: string;
  initialItems: DailyMenuItem[];
  products: MenuProduct[];
  initialSource: "directus" | "local";
}

function shiftDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const PERIOD_LABEL: Record<MealPeriod, string> = {
  all_day: "All Day",
  breakfast: "Breakfast",
  lunch: "Lunch",
  merienda: "Merienda",
};

export default function DailyMenuManager({
  initialDate,
  initialItems,
  products,
  initialSource,
}: DailyMenuManagerProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [items, setItems] = useState<DailyMenuItem[]>(initialItems);
  const [source, setSource] = useState<"directus" | "local">(initialSource);
  const [periodFilter, setPeriodFilter] = useState<"all" | MealPeriod>("all");
  const [loadingDate, setLoadingDate] = useState(false);
  const [copying, setCopying] = useState(false);
  const [banner, setBanner] = useState<{
    type: "error" | "info";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DailyMenuItem | null>(null);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [productId, setProductId] = useState("");
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>("lunch");
  const [plannedServings, setPlannedServings] = useState("30");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    MENU_CATEGORIES.forEach((c) => map.set(c.slug, c.name));
    return map;
  }, []);

  const selectableProducts = useMemo(() => {
    if (showAllProducts) return products;
    const cooked = products.filter((p) => p.itemType === "cooked");
    return cooked.length > 0 ? cooked : products;
  }, [products, showAllProducts]);

  const filteredItems = useMemo(() => {
    if (periodFilter === "all") return items;
    return items.filter((i) => i.mealPeriod === periodFilter);
  }, [items, periodFilter]);

  const stats = useMemo(() => {
    const totalPlanned = items.reduce((s, i) => s + i.plannedServings, 0);
    const totalRemaining = items.reduce((s, i) => s + i.remainingServings, 0);
    const ubosCount = items.filter(
      (i) => !i.isActive || i.remainingServings <= 0
    ).length;
    return {
      dishes: items.length,
      totalPlanned,
      totalRemaining,
      ubosCount,
    };
  }, [items]);

  const loadDate = async (nextDate: string) => {
    setSelectedDate(nextDate);
    setBanner(null);
    setLoadingDate(true);
    try {
      const res = await fetch(
        `/api/menu/daily?date=${encodeURIComponent(nextDate)}`
      );
      const json = await res.json();
      if (res.ok) {
        setItems(json.items ?? []);
        if (json.source) setSource(json.source);
      } else {
        setBanner({
          type: "error",
          text: json?.message || "Failed to load daily menu.",
        });
      }
    } catch {
      setBanner({ type: "error", text: "Network error loading daily menu." });
    } finally {
      setLoadingDate(false);
    }
  };

  const handleCopyPreviousDay = async () => {
    const prevDate = shiftDate(selectedDate, -1);
    setBanner(null);
    setCopying(true);
    try {
      const res = await fetch("/api/menu/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "copy",
          fromDate: prevDate,
          toDate: selectedDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: json?.message || `No meals found on ${prevDate}.`,
        });
        return;
      }
      setItems(json.items ?? []);
      if (json.source) setSource(json.source);
      setBanner({
        type: "info",
        text: `Copied ${json.copiedCount} meal(s) from ${formatReadableDate(prevDate)}.`,
      });
    } catch {
      setBanner({ type: "error", text: "Unable to copy previous day's menu." });
    } finally {
      setCopying(false);
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setShowAllProducts(false);
    const defaultList = products.filter((p) => p.itemType === "cooked");
    const first = (defaultList.length > 0 ? defaultList : products)[0];
    setProductId(first?.id ?? "");
    setMealPeriod(periodFilter === "all" ? "lunch" : periodFilter);
    setPlannedServings("30");
    setNotes("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: DailyMenuItem) => {
    setEditingItem(item);
    setProductId(item.productId);
    setMealPeriod(item.mealPeriod);
    setPlannedServings(String(item.plannedServings));
    setNotes(item.notes ?? "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const qty = Math.floor(Number(plannedServings));
    if (!Number.isFinite(qty) || qty < 1) {
      setFormError("Enter at least 1 serving.");
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        const res = await fetch(`/api/menu/daily/${editingItem.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plannedServings: qty,
            mealPeriod,
            notes: notes.trim() || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json?.message || "Failed to update daily meal.");
          return;
        }
        setItems((prev) =>
          prev.map((i) => (i.id === editingItem.id ? json.item : i))
        );
      } else {
        if (!productId) {
          setFormError("Select a meal.");
          return;
        }
        const res = await fetch("/api/menu/daily", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            menuDate: selectedDate,
            mealPeriod,
            productId,
            plannedServings: qty,
            notes: notes.trim() || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json?.message || "Failed to schedule meal.");
          return;
        }
        if (json.source) setSource(json.source);
        setItems((prev) => {
          const exists = prev.some((i) => i.id === json.item.id);
          return exists
            ? prev.map((i) => (i.id === json.item.id ? json.item : i))
            : [json.item, ...prev];
        });
      }

      setModalOpen(false);
    } catch {
      setFormError("Network error while saving daily meal.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddBatch = async (item: DailyMenuItem, extra: number) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/menu/daily/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addBatch: extra }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? json.item : i))
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (item: DailyMenuItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/menu/daily/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? json.item : i))
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: DailyMenuItem) => {
    const ok = window.confirm(
      `Remove "${item.productName}" from ${formatReadableDate(selectedDate)}?`
    );
    if (!ok) return;

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/menu/daily/${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
              Tinda Today · Per-Day Meal &amp; Servings Planner
            </p>
            <span className="rounded border border-[#E4E2DC] bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#6E6C66]">
              {source === "directus" ? "Directus Live" : "Local Store"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            Daily Menu — {formatReadableDate(selectedDate)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={copying || loadingDate}
            onClick={handleCopyPreviousDay}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-white px-3 py-2 text-xs font-medium text-[#4E4C47] hover:bg-[#FAF9F6] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {copying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>Copy Previous Day</span>
          </button>

          <button
            type="button"
            disabled={products.length === 0}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Meal for Day</span>
          </button>
        </div>
      </div>

      {/* Date Picker Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E2DC] bg-white px-4 py-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => loadDate(shiftDate(selectedDate, -1))}
            aria-label="Previous day"
            className="rounded-md border border-[#E4E2DC] p-1.5 text-[#4E4C47] hover:bg-[#FAF9F6] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) loadDate(e.target.value);
            }}
            className="rounded-md border border-[#D6D3CB] bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-medium text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
          />

          <button
            type="button"
            onClick={() => loadDate(shiftDate(selectedDate, 1))}
            aria-label="Next day"
            className="rounded-md border border-[#E4E2DC] p-1.5 text-[#4E4C47] hover:bg-[#FAF9F6] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {selectedDate !== initialDate && (
            <button
              type="button"
              onClick={() => loadDate(initialDate)}
              className="ml-1 rounded-md border border-[#E4E2DC] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#141413] hover:bg-[#FAF9F6] cursor-pointer"
            >
              Today
            </button>
          )}
        </div>

        {/* Period filter tabs */}
        <div className="inline-flex flex-wrap rounded-md border border-[#E4E2DC] bg-[#FAF9F6] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setPeriodFilter("all")}
            className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              periodFilter === "all"
                ? "bg-[#141413] text-white"
                : "text-[#6E6C66] hover:text-[#141413]"
            }`}
          >
            All ({items.length})
          </button>
          {MEAL_PERIODS.map((p) => {
            const count = items.filter((i) => i.mealPeriod === p.value).length;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriodFilter(p.value)}
                className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  periodFilter === p.value
                    ? "bg-[#141413] text-white"
                    : "text-[#6E6C66] hover:text-[#141413]"
                }`}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Banner */}
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`rounded-md border px-4 py-2.5 text-xs ${
            banner.type === "error"
              ? "border-[#E5B4AC] bg-[#FDF4F2] text-[#9A2E1B]"
              : "border-[#B7D6C4] bg-[#F2F9F5] text-[#1E5C3A]"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E4E2DC] rounded-lg bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E4E2DC] overflow-hidden">
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Dishes Scheduled</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#141413]">
            {stats.dishes}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Planned Servings</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#141413]">
            {stats.totalPlanned}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Remaining Servings</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#1E5C3A]">
            {stats.totalRemaining}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Ubos / Closed</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#B8411D]">
            {stats.ubosCount}
          </p>
        </div>
      </div>

      {/* Scheduled Meals Table */}
      <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
        <div className="border-b border-[#E4E2DC] px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">
            Meals &amp; Serving Allocations
          </h2>
          <span className="font-mono text-[11px] text-[#6E6C66]">
            {loadingDate ? "LOADING…" : `${filteredItems.length} SCHEDULED`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
                <th className="py-2.5 pl-5 pr-3 font-medium">Dish / Meal</th>
                <th className="py-2.5 px-3 font-medium">Period</th>
                <th className="py-2.5 px-3 font-medium">Servings</th>
                <th className="py-2.5 px-3 font-medium">Add Batch</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] text-sm">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-[#6E6C66]"
                  >
                    No meals scheduled for{" "}
                    <span className="font-medium text-[#141413]">
                      {formatReadableDate(selectedDate)}
                    </span>
                    . Click &ldquo;Add Meal for Day&rdquo; to set dishes and
                    serving counts.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isBusy = busyId === item.id;
                  const pct =
                    item.plannedServings > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (item.remainingServings / item.plannedServings) *
                              100
                          )
                        )
                      : 0;
                  const isUbos = !item.isActive || item.remainingServings <= 0;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="h-9 w-9 rounded-md border border-[#E4E2DC] object-cover shrink-0 bg-[#FAF9F6]"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E2DC] bg-[#FAF9F6] text-[#9E9B94] shrink-0"
                            >
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-[#141413] truncate">
                              {item.productName}
                            </p>
                            <p className="font-mono text-[11px] text-[#6E6C66]">
                              {item.productCode} ·{" "}
                              {categoryNameMap.get(item.categorySlug) ??
                                item.categorySlug}
                              {item.notes ? ` · ${item.notes}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-block rounded border border-[#E4E2DC] bg-[#FAF9F6] px-2 py-0.5 font-mono text-[11px] text-[#4E4C47]">
                          {PERIOD_LABEL[item.mealPeriod]}
                        </span>
                      </td>

                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="flex items-baseline justify-between font-mono text-xs">
                          <span className="font-semibold text-[#141413]">
                            {item.remainingServings}{" "}
                            <span className="font-normal text-[#6E6C66]">
                              / {item.plannedServings} {item.unit}s
                            </span>
                          </span>
                          <span className="text-[11px] text-[#6E6C66]">
                            {item.soldServings} sold
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isUbos
                                ? "bg-[#C84B24]"
                                : pct <= 25
                                  ? "bg-[#D97706]"
                                  : "bg-[#141413]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {[5, 10, 20].map((extra) => (
                            <button
                              key={extra}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAddBatch(item, extra)}
                              className="rounded border border-[#E4E2DC] bg-white px-2 py-1 font-mono text-[11px] font-medium text-[#4E4C47] hover:border-[#141413] hover:text-[#141413] transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              +{extra}
                            </button>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(item)}
                          className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                            !isUbos
                              ? "border-[#B7D6C4] bg-[#F2F9F5] text-[#1E5C3A] hover:bg-[#E4F2EA]"
                              : "border-[#F2CFC2] bg-[#FDF2EE] text-[#B8411D] hover:bg-[#FAE4DC]"
                          }`}
                        >
                          {!isUbos ? "SERVING" : "UBOS"}
                        </button>
                      </td>

                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.productName}`}
                            className="rounded p-1.5 text-[#6E6C66] hover:bg-[#ECEAE3] hover:text-[#141413] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item)}
                            aria-label={`Remove ${item.productName}`}
                            className="rounded p-1.5 text-[#6E6C66] hover:bg-[#FDF2EE] hover:text-[#B8411D] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Daily Meal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="daily-meal-modal-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#E4E2DC] bg-white my-auto">
            <div className="flex items-center justify-between border-b border-[#E4E2DC] px-6 py-4">
              <div>
                <h2
                  id="daily-meal-modal-title"
                  className="text-base font-semibold text-[#141413]"
                >
                  {editingItem ? "Edit Daily Servings" : "Add Meal for Day"}
                </h2>
                <p className="font-mono text-[11px] text-[#6E6C66]">
                  {formatReadableDate(selectedDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded p-1 text-[#6E6C66] hover:bg-[#F6F5F1] hover:text-[#141413] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#E5B4AC] bg-[#FDF4F2] px-3.5 py-2 text-xs text-[#9A2E1B]"
                >
                  {formError}
                </div>
              )}

              {/* Dish Selector */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#141413]">
                    Meal / Dish
                  </label>
                  {!editingItem && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6C66] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showAllProducts}
                        onChange={(e) => setShowAllProducts(e.target.checked)}
                        className="h-3 w-3 accent-[#141413] cursor-pointer"
                      />
                      <span>Include packaged</span>
                    </label>
                  )}
                </div>

                {editingItem ? (
                  <div className="rounded-md border border-[#E4E2DC] bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-[#141413]">
                    {editingItem.productCode} — {editingItem.productName}
                  </div>
                ) : (
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                  >
                    {selectableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.productCode} — {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Meal Period */}
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1.5">
                  Serving Period
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {MEAL_PERIODS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setMealPeriod(p.value)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        mealPeriod === p.value
                          ? "border-[#141413] bg-[#141413] text-white"
                          : "border-[#D6D3CB] bg-[#FAF9F6] text-[#4E4C47]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Servings Allocation */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#141413]">
                    Planned Servings
                  </label>
                  <div className="flex items-center gap-1">
                    {[15, 20, 30, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPlannedServings(String(preset))}
                        className="rounded border border-[#E4E2DC] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4E4C47] hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={plannedServings}
                  onChange={(e) => setPlannedServings(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                />
                {editingItem && (
                  <p className="mt-1 font-mono text-[11px] text-[#6E6C66]">
                    Already sold: {editingItem.soldServings} · New remaining:{" "}
                    {Math.max(
                      0,
                      Math.floor(Number(plannedServings) || 0) -
                        editingItem.soldServings
                    )}
                  </p>
                )}
              </div>

              {/* Kitchen Note */}
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Kitchen Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kaldero #1, Batch 2 at 12:30 PM"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EFECE6]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#D6D3CB] px-4 py-2 text-xs font-medium text-[#4E4C47] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-md bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2B2B28] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingItem ? "Save Servings" : "Add to Menu"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
