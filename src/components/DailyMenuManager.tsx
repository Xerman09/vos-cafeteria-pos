"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Search,
  X,
  Plus,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { MENU_CATEGORIES, type MenuProduct } from "@/lib/menu-types";
import {
  MEAL_PERIODS,
  type DailyMenuItem,
  type MealPeriod,
} from "@/lib/daily-menu-types";

interface DailyMenuManagerProps {
  todayISO: string;
  initialWeekStart: string; // Monday YYYY-MM-DD
  initialItems: DailyMenuItem[];
  products: MenuProduct[];
  initialSource: "directus" | "local";
}

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function formatDayHeader(iso: string): { weekday: string; dayNum: string; month: string } {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: dt.toLocaleDateString("en-PH", { weekday: "short", timeZone: "UTC" }),
    dayNum: String(d),
    month: dt.toLocaleDateString("en-PH", { month: "short", timeZone: "UTC" }),
  };
}

function formatWeekRange(startISO: string, endISO: string): string {
  const [sy, sm, sd] = startISO.split("-").map(Number);
  const [ey, em, ed] = endISO.split("-").map(Number);
  const startDt = new Date(Date.UTC(sy, sm - 1, sd));
  const endDt = new Date(Date.UTC(ey, em - 1, ed));

  const startStr = startDt.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const endStr = endDt.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${startStr} – ${endStr}`;
}

const PERIOD_SHORT: Record<MealPeriod, string> = {
  all_day: "ALL DAY",
  breakfast: "AM",
  lunch: "LUNCH",
  merienda: "PM",
};

export default function DailyMenuManager({
  todayISO,
  initialWeekStart,
  initialItems,
  products,
  initialSource,
}: DailyMenuManagerProps) {
  const [weekStart, setWeekStart] = useState(initialWeekStart);
  const [items, setItems] = useState<DailyMenuItem[]>(initialItems);
  const [source, setSource] = useState<"directus" | "local">(initialSource);
  const [loadingWeek, setLoadingWeek] = useState(false);

  // Left palette filters & drop defaults
  const [paletteSearch, setPaletteSearch] = useState("");
  const [paletteFilter, setPaletteFilter] = useState<"cooked" | "all">("cooked");
  const [dropPeriod, setDropPeriod] = useState<MealPeriod>("lunch");
  const [defaultServings, setDefaultServings] = useState("30");

  // Drag & drop state
  const [draggingProductId, setDraggingProductId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  // Inline serving edits map: itemId -> string draft value
  const [servingDrafts, setServingDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Quick-assign modal for tap/click fallback
  const [quickAssignProduct, setQuickAssignProduct] = useState<MenuProduct | null>(
    null
  );
  const [quickAssignDate, setQuickAssignDate] = useState<string>(todayISO);
  const [quickAssignServings, setQuickAssignServings] = useState<string>("30");

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(weekStart, i)),
    [weekStart]
  );
  const weekEnd = weekDays[6];

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    MENU_CATEGORIES.forEach((c) => map.set(c.slug, c.name));
    return map;
  }, []);

  const paletteProducts = useMemo(() => {
    const q = paletteSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (paletteFilter === "cooked" && p.itemType !== "cooked") return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.productCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, paletteFilter, paletteSearch]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, DailyMenuItem[]>();
    weekDays.forEach((d) => map.set(d, []));
    for (const item of items) {
      const list = map.get(item.menuDate);
      if (list) list.push(item);
    }
    return map;
  }, [items, weekDays]);

  const weekStats = useMemo(() => {
    const totalServings = items.reduce((s, i) => s + i.plannedServings, 0);
    const activeDays = weekDays.filter(
      (d) => (itemsByDate.get(d)?.length ?? 0) > 0
    ).length;
    return {
      totalScheduled: items.length,
      totalServings,
      activeDays,
    };
  }, [items, weekDays, itemsByDate]);

  const loadWeek = async (nextStart: string) => {
    const nextEnd = addDaysISO(nextStart, 6);
    setWeekStart(nextStart);
    setLoadingWeek(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/menu/daily?startDate=${encodeURIComponent(nextStart)}&endDate=${encodeURIComponent(nextEnd)}`
      );
      const json = await res.json();
      if (res.ok) {
        setItems(json.items ?? []);
        if (json.source) setSource(json.source);
      } else {
        setErrorMsg(json?.message || "Failed to load week schedule.");
      }
    } catch {
      setErrorMsg("Network error loading week schedule.");
    } finally {
      setLoadingWeek(false);
    }
  };

  const scheduleMealOnDay = async (
    productId: string,
    targetDate: string,
    servingsCount?: number
  ) => {
    const qty = Math.max(
      1,
      Math.floor(servingsCount ?? (Number(defaultServings) || 30))
    );
    setErrorMsg(null);
    setBusyId(`drop-${targetDate}`);
    try {
      const res = await fetch("/api/menu/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuDate: targetDate,
          mealPeriod: dropPeriod,
          productId,
          plannedServings: qty,
          notes: null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.message || "Failed to add meal.");
        return;
      }
      if (json.source) setSource(json.source);
      setItems((prev) => {
        const exists = prev.some((i) => i.id === json.item.id);
        return exists
          ? prev.map((i) => (i.id === json.item.id ? json.item : i))
          : [...prev, json.item];
      });
    } catch {
      setErrorMsg("Network error scheduling meal.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveServings = async (item: DailyMenuItem, nextRaw: string) => {
    const parsed = Math.floor(Number(nextRaw));
    setServingDrafts((prev) => {
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });

    if (!Number.isFinite(parsed) || parsed < 0 || parsed === item.plannedServings) {
      return;
    }

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/menu/daily/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plannedServings: parsed }),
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

  const handleRemove = async (item: DailyMenuItem) => {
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

  // Native HTML5 Drag Handlers
  const onDragStartProduct = (e: React.DragEvent, product: MenuProduct) => {
    setDraggingProductId(product.id);
    e.dataTransfer.setData("text/plain", product.id);
    e.dataTransfer.effectAllowed = "copy";
  };

  const onDragEndProduct = () => {
    setDraggingProductId(null);
    setDragOverDate(null);
  };

  const onDragOverDay = (e: React.DragEvent, dateISO: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (dragOverDate !== dateISO) {
      setDragOverDate(dateISO);
    }
  };

  const onDropOnDay = async (e: React.DragEvent, dateISO: string) => {
    e.preventDefault();
    const droppedProductId =
      e.dataTransfer.getData("text/plain") || draggingProductId;
    setDragOverDate(null);
    setDraggingProductId(null);
    if (!droppedProductId) return;
    await scheduleMealOnDay(droppedProductId, dateISO);
  };

  return (
    <div className="space-y-5">
      {/* Header & Week Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
              Weekly Menu · Drag Meals to Any Day
            </p>
            <span className="rounded border border-[#E4E2DC] bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#6E6C66]">
              {source === "directus" ? "Directus Live" : "Local Store"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            {formatWeekRange(weekStart, weekEnd)}
          </h1>
        </div>

        {/* Week Navigation + Drop Defaults */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-[#E4E2DC] bg-white p-0.5">
            <button
              type="button"
              onClick={() => loadWeek(addDaysISO(weekStart, -7))}
              aria-label="Previous week"
              className="rounded p-1.5 text-[#4E4C47] hover:bg-[#FAF9F6] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => loadWeek(initialWeekStart)}
              className="px-2.5 py-1 font-mono text-xs font-medium text-[#141413] hover:bg-[#FAF9F6] rounded cursor-pointer"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => loadWeek(addDaysISO(weekStart, 7))}
              aria-label="Next week"
              className="rounded p-1.5 text-[#4E4C47] hover:bg-[#FAF9F6] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-[#E4E2DC] bg-white px-3 py-1.5 text-xs">
            <span className="text-[#6E6C66]">On drop:</span>
            <select
              value={dropPeriod}
              onChange={(e) => setDropPeriod(e.target.value as MealPeriod)}
              aria-label="Default serving period"
              className="bg-transparent font-medium text-[#141413] outline-none cursor-pointer"
            >
              {MEAL_PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <span className="text-[#D6D3CB]">|</span>
            <label className="text-[#6E6C66]" htmlFor="default-servings">
              Servings:
            </label>
            <input
              id="default-servings"
              type="number"
              min="1"
              value={defaultServings}
              onChange={(e) => setDefaultServings(e.target.value)}
              className="w-14 rounded border border-[#D6D3CB] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#141413] text-center outline-none focus:border-[#141413] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E2DC] bg-white px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4 font-mono">
          <span className="text-[#6E6C66]">
            DAYS PLANNED:{" "}
            <strong className="text-[#141413]">{weekStats.activeDays}/7</strong>
          </span>
          <span className="text-[#6E6C66]">
            MEALS:{" "}
            <strong className="text-[#141413]">
              {weekStats.totalScheduled}
            </strong>
          </span>
          <span className="text-[#6E6C66]">
            TOTAL SERVINGS:{" "}
            <strong className="text-[#1E5C3A]">
              {weekStats.totalServings}
            </strong>
          </span>
        </div>
        {loadingWeek && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#6E6C66]">
            <Loader2 className="h-3 w-3 animate-spin" />
            Loading week…
          </span>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-[#E5B4AC] bg-[#FDF4F2] px-4 py-2.5 text-xs text-[#9A2E1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Main Split: Left Draggable Meals Palette + Right 7-Day Week Board */}
      <div className="flex flex-col xl:flex-row gap-4 items-start">
        {/* LEFT SIDE: Draggable Meal Palette */}
        <aside className="w-full xl:w-[250px] shrink-0 rounded-lg border border-[#E4E2DC] bg-white overflow-hidden xl:sticky xl:top-20">
          <div className="border-b border-[#E4E2DC] px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider font-mono text-[#141413]">
                Meals Palette
              </h2>
              <div className="inline-flex rounded border border-[#E4E2DC] bg-[#FAF9F6] p-0.5 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setPaletteFilter("cooked")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    paletteFilter === "cooked"
                      ? "bg-[#141413] text-white"
                      : "text-[#6E6C66]"
                  }`}
                >
                  COOKED
                </button>
                <button
                  type="button"
                  onClick={() => setPaletteFilter("all")}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    paletteFilter === "all"
                      ? "bg-[#141413] text-white"
                      : "text-[#6E6C66]"
                  }`}
                >
                  ALL
                </button>
              </div>
            </div>

            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A8882]" />
              <input
                type="search"
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                placeholder="Filter meals…"
                className="w-full rounded-md border border-[#E4E2DC] bg-[#FAF9F6] py-1.5 pl-8 pr-2.5 text-xs text-[#141413] placeholder:text-[#8A8882] outline-none focus:border-[#141413] focus:bg-white"
              />
            </div>

            <p className="mt-2 text-[11px] text-[#6E6C66]">
              Drag any dish into a day column on the right.
            </p>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-[#EFECE6]">
            {paletteProducts.length === 0 ? (
              <p className="p-4 text-xs text-[#6E6C66] text-center">
                No matching meals.
              </p>
            ) : (
              paletteProducts.map((product) => (
                <div
                  key={product.id}
                  draggable
                  onDragStart={(e) => onDragStartProduct(e, product)}
                  onDragEnd={onDragEndProduct}
                  className={`group flex items-center gap-2.5 px-3 py-2.5 bg-white hover:bg-[#FAF9F6] cursor-grab active:cursor-grabbing transition-colors ${
                    draggingProductId === product.id ? "opacity-45" : ""
                  }`}
                >
                  <GripVertical className="h-4 w-4 text-[#B5B2AA] group-hover:text-[#141413] shrink-0" />

                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-8 w-8 rounded border border-[#E4E2DC] object-cover shrink-0 bg-[#FAF9F6]"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded border border-[#E4E2DC] bg-[#FAF9F6] text-[#9E9B94] shrink-0"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#141413] truncate">
                      {product.name}
                    </p>
                    <p className="font-mono text-[10px] text-[#6E6C66] truncate">
                      {categoryNameMap.get(product.categorySlug) ??
                        product.categorySlug}
                    </p>
                  </div>

                  {/* Click fallback for mobile / non-drag */}
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAssignProduct(product);
                      setQuickAssignDate(
                        weekDays.includes(todayISO) ? todayISO : weekDays[0]
                      );
                      setQuickAssignServings(defaultServings || "30");
                    }}
                    title="Assign to a day"
                    aria-label={`Assign ${product.name} to a day`}
                    className="rounded border border-[#E4E2DC] p-1 text-[#6E6C66] hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* RIGHT SIDE: 7-Day Week Grid */}
        <section className="w-full xl:flex-1 min-w-0 overflow-x-auto pb-2">
          <div className="grid grid-cols-7 min-w-[840px] xl:min-w-0 gap-2">
            {weekDays.map((dateISO) => {
              const header = formatDayHeader(dateISO);
              const isToday = dateISO === todayISO;
              const dayItems = itemsByDate.get(dateISO) ?? [];
              const dayServings = dayItems.reduce(
                (s, i) => s + i.plannedServings,
                0
              );
              const isOver = dragOverDate === dateISO;

              return (
                <div
                  key={dateISO}
                  onDragOver={(e) => onDragOverDay(e, dateISO)}
                  onDragLeave={() => {
                    if (dragOverDate === dateISO) setDragOverDate(null);
                  }}
                  onDrop={(e) => onDropOnDay(e, dateISO)}
                  className={`flex flex-col rounded-lg border bg-white min-h-[520px] transition-colors ${
                    isOver
                      ? "border-[#C84B24] bg-[#FDF9F7] ring-1 ring-[#C84B24]"
                      : isToday
                        ? "border-[#141413]"
                        : "border-[#E4E2DC]"
                  }`}
                >
                  {/* Day Column Header */}
                  <div
                    className={`border-b px-2.5 py-2.5 ${
                      isToday
                        ? "border-[#141413] bg-[#141413] text-white rounded-t-[7px]"
                        : "border-[#E4E2DC] bg-[#FAF9F6] text-[#141413] rounded-t-[7px]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-[10px] uppercase tracking-wider ${
                          isToday ? "text-[#D6D3CB]" : "text-[#6E6C66]"
                        }`}
                      >
                        {header.weekday}
                      </span>
                      {isToday && (
                        <span className="rounded bg-[#C84B24] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-white">
                          Today
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm font-semibold">
                      {header.month} {header.dayNum}
                    </p>
                  </div>

                  {/* Scheduled Meals List */}
                  <div className="flex-1 p-1.5 space-y-2">
                    {dayItems.length === 0 ? (
                      <div
                        className={`h-full min-h-[120px] rounded-md border border-dashed flex items-center justify-center p-2 text-center ${
                          isOver
                            ? "border-[#C84B24] text-[#C84B24]"
                            : "border-[#E4E2DC] text-[#9E9B94]"
                        }`}
                      >
                        <span className="font-mono text-[10px] uppercase leading-relaxed">
                          {isOver ? "Drop here" : "Drop meal"}
                        </span>
                      </div>
                    ) : (
                      dayItems.map((item) => {
                        const draftValue =
                          servingDrafts[item.id] ?? String(item.plannedServings);
                        const isBusy = busyId === item.id;
                        const isUbos =
                          !item.isActive || item.remainingServings <= 0;

                        return (
                          <div
                            key={item.id}
                            className={`rounded-md border p-2 overflow-hidden transition-colors ${
                              isUbos
                                ? "border-[#F2CFC2] bg-[#FDF8F6]"
                                : "border-[#E4E2DC] bg-[#FAF9F6]"
                            }`}
                          >
                            {/* Top row: dish name + remove */}
                            <div className="flex items-start justify-between gap-1">
                              <p className="text-[12px] font-semibold text-[#141413] leading-tight line-clamp-2 min-w-0">
                                {item.productName}
                              </p>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRemove(item)}
                                aria-label={`Remove ${item.productName}`}
                                className="rounded p-0.5 text-[#8A8882] hover:bg-[#EFECE6] hover:text-[#9A2E1B] shrink-0 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>

                            {/* Period + Status */}
                            <div className="mt-1.5 flex items-center justify-between gap-1">
                              <span className="font-mono text-[9px] uppercase text-[#6E6C66] truncate">
                                {PERIOD_SHORT[item.mealPeriod]}
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleStatus(item)}
                                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-medium border shrink-0 cursor-pointer ${
                                  !isUbos
                                    ? "border-[#B7D6C4] bg-[#F2F9F5] text-[#1E5C3A]"
                                    : "border-[#F2CFC2] bg-[#FDF2EE] text-[#B8411D]"
                                }`}
                              >
                                {!isUbos ? "SERVING" : "UBOS"}
                              </button>
                            </div>

                            {/* Direct Inline Servings Input */}
                            <div className="mt-2 border-t border-[#E8E5DE] pt-1.5 space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <label
                                  htmlFor={`servings-${item.id}`}
                                  className="font-mono text-[10px] text-[#6E6C66] shrink-0"
                                >
                                  Servings
                                </label>
                                <input
                                  id={`servings-${item.id}`}
                                  type="number"
                                  min="0"
                                  disabled={isBusy}
                                  value={draftValue}
                                  onChange={(e) =>
                                    setServingDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  onBlur={() =>
                                    handleSaveServings(item, draftValue)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  className="w-12 min-w-0 rounded border border-[#D6D3CB] bg-white px-1 py-0.5 font-mono text-xs font-semibold text-[#141413] text-center outline-none focus:border-[#141413]"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Day Column Footer */}
                  <div className="border-t border-[#EFECE6] px-2 py-2 flex items-center justify-between font-mono text-[10px] text-[#6E6C66]">
                    <span>
                      {dayItems.length}{" "}
                      {dayItems.length === 1 ? "meal" : "meals"}
                    </span>
                    <span className="font-semibold text-[#141413]">
                      {dayServings} srv
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Quick Assign Modal (tap/click fallback) */}
      {quickAssignProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#E4E2DC] bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#141413]">
                  Assign {quickAssignProduct.name}
                </h3>
                <p className="text-xs text-[#6E6C66]">
                  Choose a day in this week and number of servings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAssignProduct(null)}
                className="rounded p-1 text-[#6E6C66] hover:bg-[#F6F5F1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Day
                </label>
                <select
                  value={quickAssignDate}
                  onChange={(e) => setQuickAssignDate(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#141413]"
                >
                  {weekDays.map((d) => {
                    const h = formatDayHeader(d);
                    return (
                      <option key={d} value={d}>
                        {h.weekday}, {h.month} {h.dayNum} ({d})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Servings
                </label>
                <input
                  type="number"
                  min="1"
                  value={quickAssignServings}
                  onChange={(e) => setQuickAssignServings(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EFECE6]">
              <button
                type="button"
                onClick={() => setQuickAssignProduct(null)}
                className="rounded-md border border-[#D6D3CB] px-3 py-1.5 text-xs font-medium text-[#4E4C47] hover:bg-[#FAF9F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await scheduleMealOnDay(
                    quickAssignProduct.id,
                    quickAssignDate,
                    Number(quickAssignServings) || 30
                  );
                  setQuickAssignProduct(null);
                }}
                className="rounded-md bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2B2B28] cursor-pointer"
              >
                Add to Day
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
