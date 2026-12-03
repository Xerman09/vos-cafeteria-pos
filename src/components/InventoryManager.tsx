"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  X,
  Loader2,
  Image as ImageIcon,
  ArrowUpRight,
} from "lucide-react";
import { MENU_CATEGORIES, type MenuProduct } from "@/lib/menu-types";
import type { StockMovement } from "@/lib/inventory-types";

interface InventoryManagerProps {
  initialProducts: MenuProduct[];
  initialMovements: StockMovement[];
  initialSource: "directus" | "local";
}

function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isLowStock(p: MenuProduct): boolean {
  const qty = p.stockQty ?? 0;
  if (qty <= 0) return true;
  if (p.lowStockThreshold !== null && qty <= p.lowStockThreshold) return true;
  return false;
}

export default function InventoryManager({
  initialProducts,
  initialMovements,
  initialSource,
}: InventoryManagerProps) {
  const [products, setProducts] = useState<MenuProduct[]>(initialProducts);
  const [movements, setMovements] = useState<StockMovement[]>(initialMovements);
  const [source, setSource] = useState<"directus" | "local">(initialSource);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "low">("all");

  // Stock-In Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [qtyAdded, setQtyAdded] = useState<string>("");
  const [unitCost, setUnitCost] = useState<string>("");
  const [updateProductCost, setUpdateProductCost] = useState<boolean>(true);
  const [supplier, setSupplier] = useState<string>("");
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    MENU_CATEGORIES.forEach((c) => map.set(c.slug, c.name));
    return map;
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (filterMode === "low" && !isLowStock(p)) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.productCode.toLowerCase().includes(q) ||
          (p.barcode ? p.barcode.toLowerCase().includes(q) : false)
        );
      }
      return true;
    });
  }, [products, filterMode, searchQuery]);

  const stats = useMemo(() => {
    const totalUnits = products.reduce((sum, p) => sum + (p.stockQty ?? 0), 0);
    const lowCount = products.filter(isLowStock).length;
    return {
      skuCount: products.length,
      totalUnits,
      lowCount,
      movementCount: movements.length,
    };
  }, [products, movements]);

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  const openStockInModal = (product?: MenuProduct) => {
    const chosen = product ?? products[0] ?? null;
    setSelectedProductId(chosen?.id ?? "");
    setQtyAdded("");
    setUnitCost(
      chosen?.costPrice !== null && chosen?.costPrice !== undefined
        ? String(chosen.costPrice)
        : ""
    );
    setUpdateProductCost(true);
    setSupplier("");
    setReferenceNo("");
    setNotes("");
    setFormError(null);
    setModalOpen(true);
  };

  const handleProductSelectChange = (nextId: string) => {
    setSelectedProductId(nextId);
    const found = products.find((p) => p.id === nextId);
    setUnitCost(
      found?.costPrice !== null && found?.costPrice !== undefined
        ? String(found.costPrice)
        : ""
    );
  };

  const addPresetQty = (amount: number) => {
    const current = Math.max(0, Math.floor(Number(qtyAdded) || 0));
    setQtyAdded(String(current + amount));
  };

  const parsedQty = Math.floor(Number(qtyAdded) || 0);
  const parsedCost = unitCost.trim() === "" ? null : Number(unitCost);
  const previewTotalCost =
    parsedQty > 0 && parsedCost !== null && Number.isFinite(parsedCost)
      ? parsedQty * parsedCost
      : null;

  const handleStockInSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedProductId) {
      setFormError("Select a packaged/retail product.");
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setFormError("Enter a quantity of at least 1.");
      return;
    }
    if (parsedCost !== null && (!Number.isFinite(parsedCost) || parsedCost < 0)) {
      setFormError("Enter a valid unit cost.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inventory/stock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          qtyAdded: parsedQty,
          unitCost: parsedCost,
          updateProductCost,
          supplier: supplier.trim() || null,
          referenceNo: referenceNo.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setFormError(json?.message || "Failed to record stock-in.");
        return;
      }

      if (json.source) setSource(json.source);
      if (json.product) {
        setProducts((prev) =>
          prev.map((p) => (p.id === json.product.id ? json.product : p))
        );
      }
      if (json.movement) {
        setMovements((prev) => [json.movement, ...prev]);
      }

      setModalOpen(false);
    } catch {
      setFormError("Network error while recording stock-in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
              Packaged &amp; Retail Goods · Stock-In
            </p>
            <span className="rounded border border-[#E4E2DC] bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#6E6C66]">
              {source === "directus" ? "Directus Live" : "Local Store"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            Inventory &amp; Stock-In
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/pos/menu"
            className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DC] bg-white px-3 py-2 text-xs font-medium text-[#4E4C47] hover:bg-[#FAF9F6] transition-colors"
          >
            <span>Menu Items</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={products.length === 0}
            onClick={() => openStockInModal()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Record Stock-In</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E4E2DC] rounded-lg bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E4E2DC] overflow-hidden">
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Tracked Retail SKUs</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#141413]">
            {stats.skuCount}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Total Units on Hand</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#141413]">
            {stats.totalUnits.toLocaleString("en-PH")}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Low / Out of Stock</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#B8411D]">
            {stats.lowCount}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Stock-In Entries</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#1E5C3A]">
            {stats.movementCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A8882]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search softdrinks, snacks, barcode…"
            className="w-full rounded-md border border-[#E4E2DC] bg-white py-2 pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] outline-none focus:border-[#141413]"
          />
        </div>

        <div className="inline-flex rounded-md border border-[#E4E2DC] bg-white p-0.5 text-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`rounded px-3 py-1 font-medium transition-colors cursor-pointer ${
              filterMode === "all"
                ? "bg-[#141413] text-white"
                : "text-[#6E6C66] hover:text-[#141413]"
            }`}
          >
            All Tracked ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("low")}
            className={`rounded px-3 py-1 font-medium transition-colors cursor-pointer ${
              filterMode === "low"
                ? "bg-[#141413] text-white"
                : "text-[#6E6C66] hover:text-[#141413]"
            }`}
          >
            Low / Out ({stats.lowCount})
          </button>
        </div>
      </div>

      {/* Current Stock Table */}
      <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
        <div className="border-b border-[#E4E2DC] px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">
            Packaged / Retail Stock Levels
          </h2>
          <span className="font-mono text-[11px] text-[#6E6C66]">
            {filteredProducts.length} ITEMS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
                <th className="py-2.5 pl-5 pr-3 font-medium">Code</th>
                <th className="py-2.5 px-3 font-medium">Product</th>
                <th className="py-2.5 px-3 font-medium">Category</th>
                <th className="py-2.5 px-3 font-medium text-right">Unit Cost</th>
                <th className="py-2.5 px-3 font-medium text-right">On Hand</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] text-sm">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-sm text-[#6E6C66]"
                  >
                    No packaged/retail products match this filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const qty = product.stockQty ?? 0;
                  const outOfStock = qty <= 0;
                  const low = !outOfStock && isLowStock(product);

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-medium text-[#141413] whitespace-nowrap">
                        {product.productCode}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          {product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.imageUrl}
                              alt={product.name}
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
                              {product.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#6E6C66]">
                              {product.barcode || `per ${product.unit}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#6E6C66] whitespace-nowrap">
                        {categoryNameMap.get(product.categorySlug) ??
                          product.categorySlug}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#6E6C66] text-right whitespace-nowrap">
                        {product.costPrice !== null
                          ? formatPeso(product.costPrice)
                          : "—"}
                      </td>
                      <td className="py-3 px-3 font-mono text-sm font-semibold text-[#141413] text-right whitespace-nowrap">
                        {qty}{" "}
                        <span className="text-[11px] font-normal text-[#6E6C66]">
                          {product.unit}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {outOfStock ? (
                          <span className="inline-block rounded border border-[#E5B4AC] bg-[#FDF4F2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#9A2E1B]">
                            OUT OF STOCK
                          </span>
                        ) : low ? (
                          <span className="inline-block rounded border border-[#F2CFC2] bg-[#FDF2EE] px-2 py-0.5 font-mono text-[10px] font-medium text-[#B8411D]">
                            LOW (≤ {product.lowStockThreshold})
                          </span>
                        ) : (
                          <span className="inline-block rounded border border-[#B7D6C4] bg-[#F2F9F5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1E5C3A]">
                            IN STOCK
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openStockInModal(product)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D6D3CB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Stock In</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Stock-In History Log */}
      <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
        <div className="border-b border-[#E4E2DC] px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">
            Recent Stock-In History
          </h2>
          <span className="font-mono text-[11px] text-[#6E6C66]">
            LATEST {movements.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
                <th className="py-2.5 pl-5 pr-3 font-medium">Date / Time</th>
                <th className="py-2.5 px-3 font-medium">Product</th>
                <th className="py-2.5 px-3 font-medium text-right">Added</th>
                <th className="py-2.5 px-3 font-medium text-right">Stock</th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Total Cost
                </th>
                <th className="py-2.5 px-3 font-medium">Supplier / Ref</th>
                <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                  Recorded By
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] text-sm">
              {movements.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs text-[#6E6C66]"
                  >
                    No stock-in records yet. Click &ldquo;Stock In&rdquo; on any
                    packaged item above to log a delivery or restock.
                  </td>
                </tr>
              ) : (
                movements.map((mov) => (
                  <tr
                    key={mov.id}
                    className="hover:bg-[#FAF9F6] transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3 font-mono text-xs text-[#6E6C66] whitespace-nowrap">
                      {formatDateTime(mov.createdAt)}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-[#141413]">
                        {mov.productName}
                      </p>
                      <p className="font-mono text-[11px] text-[#6E6C66]">
                        {mov.productCode}
                        {mov.notes ? ` · ${mov.notes}` : ""}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs font-semibold text-[#1E5C3A] text-right whitespace-nowrap">
                      +{mov.qtyChange} {mov.unit}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#6E6C66] text-right whitespace-nowrap">
                      {mov.qtyBefore} →{" "}
                      <span className="font-semibold text-[#141413]">
                        {mov.qtyAfter}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#141413] text-right whitespace-nowrap">
                      {mov.totalCost !== null ? formatPeso(mov.totalCost) : "—"}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6E6C66] whitespace-nowrap">
                      {mov.supplier || mov.referenceNo
                        ? [mov.supplier, mov.referenceNo]
                            .filter(Boolean)
                            .join(" · ")
                        : "—"}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-xs text-[#4E4C47] text-right whitespace-nowrap">
                      {mov.recordedByName}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Record Stock-In Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-in-modal-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#E4E2DC] bg-white my-auto">
            <div className="flex items-center justify-between border-b border-[#E4E2DC] px-6 py-4">
              <div>
                <h2
                  id="stock-in-modal-title"
                  className="text-base font-semibold text-[#141413]"
                >
                  Record Stock-In
                </h2>
                <p className="text-xs text-[#6E6C66]">
                  Add newly delivered or purchased retail stock.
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

            <form onSubmit={handleStockInSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#E5B4AC] bg-[#FDF4F2] px-3.5 py-2 text-xs text-[#9A2E1B]"
                >
                  {formError}
                </div>
              )}

              {/* Product Selector */}
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Packaged / Retail Product
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductSelectChange(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productCode} — {p.name} (On hand: {p.stockQty ?? 0}{" "}
                      {p.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity Added + Quick Presets */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#141413]">
                    Quantity to Add ({activeProduct?.unit ?? "pcs"})
                  </label>
                  <div className="flex items-center gap-1">
                    {[6, 12, 24, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addPresetQty(preset)}
                        className="rounded border border-[#E4E2DC] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4E4C47] hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  autoFocus
                  placeholder="e.g. 24"
                  value={qtyAdded}
                  onChange={(e) => setQtyAdded(e.target.value)}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                />
                {activeProduct && parsedQty > 0 && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#1E5C3A]">
                    Stock update: {activeProduct.stockQty ?? 0} →{" "}
                    <strong>{(activeProduct.stockQty ?? 0) + parsedQty}</strong>{" "}
                    {activeProduct.unit}
                  </p>
                )}
              </div>

              {/* Unit Cost & Total */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Unit Cost (₱, optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E6C66] mb-1">
                    Total Purchase Cost
                  </label>
                  <div className="rounded-md border border-[#EFECE6] bg-[#FAF9F6] px-3 py-2 font-mono text-sm font-semibold text-[#141413]">
                    {previewTotalCost !== null
                      ? formatPeso(previewTotalCost)
                      : "—"}
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#4E4C47] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={updateProductCost}
                  onChange={(e) => setUpdateProductCost(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#141413] cursor-pointer"
                />
                <span>Update product&apos;s saved unit cost</span>
              </label>

              {/* Supplier & Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#EFECE6] pt-4">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Supplier / Source
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Puregold, Distributor"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    DR / Receipt #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DR-00412"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-medium text-[#141413] mb-1">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2 cases Coke Mismo, morning restock"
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
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2B2B28] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Confirm Stock-In</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
