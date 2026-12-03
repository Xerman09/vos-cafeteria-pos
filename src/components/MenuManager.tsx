"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Loader2,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import {
  MENU_CATEGORIES,
  PRODUCT_UNITS,
  type CategorySlug,
  type MenuProduct,
  type ProductItemType,
  type ProductVariant,
} from "@/lib/menu-types";

interface MenuManagerProps {
  initialProducts: MenuProduct[];
  initialSource: "directus" | "local";
}

interface FormState {
  productCode: string;
  barcode: string;
  name: string;
  itemType: ProductItemType;
  categorySlug: CategorySlug;
  unit: string;
  pricingMode: "fixed" | "variants";
  sellingPrice: string;
  costPrice: string;
  variants: { id: string; label: string; price: string }[];
  trackStock: boolean;
  stockQty: string;
  lowStockThreshold: string;
  imageUrl: string;
  isAvailableToday: boolean;
}

const CATEGORY_PREFIX: Record<CategorySlug, string> = {
  ulam: "ULM",
  silog: "SLG",
  kanin: "KNN",
  sabaw: "SBW",
  merienda: "MRN",
  softdrinks: "SFT",
  inumin: "INM",
  biscuits: "BSC",
  junkfood: "JNK",
  noodles: "NDL",
  addons: "ADD",
};

function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function suggestCode(category: CategorySlug, existing: MenuProduct[]): string {
  const prefix = CATEGORY_PREFIX[category];
  const nums = existing
    .filter((p) => p.productCode.startsWith(`${prefix}-`))
    .map((p) => Number(p.productCode.split("-")[1]))
    .filter((n) => Number.isFinite(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `${prefix}-${String(next).padStart(3, "0")}`;
}

function createEmptyForm(existing: MenuProduct[], category: CategorySlug = "ulam"): FormState {
  const meta = MENU_CATEGORIES.find((c) => c.slug === category) ?? MENU_CATEGORIES[0];
  const isPackaged = meta.defaultType === "packaged";

  return {
    productCode: suggestCode(category, existing),
    barcode: "",
    name: "",
    itemType: meta.defaultType,
    categorySlug: category,
    unit: meta.defaultUnit,
    pricingMode: category === "ulam" ? "variants" : "fixed",
    sellingPrice: "",
    costPrice: "",
    variants:
      category === "ulam"
        ? [
            { id: "v-half", label: "Half", price: "" },
            { id: "v-whole", label: "Whole", price: "" },
          ]
        : [],
    trackStock: isPackaged,
    stockQty: "",
    lowStockThreshold: isPackaged ? "10" : "",
    imageUrl: "",
    isAvailableToday: true,
  };
}

export default function MenuManager({
  initialProducts,
  initialSource,
}: MenuManagerProps) {
  const [products, setProducts] = useState<MenuProduct[]>(initialProducts);
  const [source, setSource] = useState<"directus" | "local">(initialSource);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<"all" | ProductItemType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() =>
    createEmptyForm(initialProducts)
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    MENU_CATEGORIES.forEach((c) => map.set(c.slug, c.name));
    return map;
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedType !== "all" && p.itemType !== selectedType) {
        return false;
      }
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (onlyAvailable && !p.isAvailableToday) {
        return false;
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.productCode.toLowerCase().includes(q) ||
          (p.barcode ? p.barcode.toLowerCase().includes(q) : false)
        );
      }
      return true;
    });
  }, [products, selectedType, selectedCategory, onlyAvailable, searchQuery]);

  const availableCount = useMemo(
    () => products.filter((p) => p.isAvailableToday).length,
    [products]
  );

  const openCreateModal = () => {
    const defaultCat: CategorySlug =
      selectedCategory !== "all" ? (selectedCategory as CategorySlug) : "ulam";
    setEditingId(null);
    setForm(createEmptyForm(products, defaultCat));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: MenuProduct) => {
    setEditingId(product.id);
    setForm({
      productCode: product.productCode,
      barcode: product.barcode ?? "",
      name: product.name,
      itemType: product.itemType,
      categorySlug: product.categorySlug,
      unit: product.unit,
      pricingMode: product.pricingMode,
      sellingPrice: String(product.sellingPrice),
      costPrice: product.costPrice !== null ? String(product.costPrice) : "",
      variants: product.variants.map((v) => ({
        id: v.id,
        label: v.label,
        price: String(v.price),
      })),
      trackStock: product.trackStock,
      stockQty: product.stockQty !== null ? String(product.stockQty) : "",
      lowStockThreshold:
        product.lowStockThreshold !== null
          ? String(product.lowStockThreshold)
          : "",
      imageUrl: product.imageUrl ?? "",
      isAvailableToday: product.isAvailableToday,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleCategoryChange = (nextCategory: CategorySlug) => {
    const meta = MENU_CATEGORIES.find((c) => c.slug === nextCategory);
    setForm((prev) => ({
      ...prev,
      categorySlug: nextCategory,
      itemType: !editingId && meta ? meta.defaultType : prev.itemType,
      unit: !editingId && meta ? meta.defaultUnit : prev.unit,
      trackStock:
        !editingId && meta ? meta.defaultType === "packaged" : prev.trackStock,
      lowStockThreshold:
        !editingId && meta && meta.defaultType === "packaged" && !prev.lowStockThreshold
          ? "10"
          : prev.lowStockThreshold,
      productCode: editingId ? prev.productCode : suggestCode(nextCategory, products),
    }));
  };

  const applyHalfWholePreset = () => {
    setForm((prev) => ({
      ...prev,
      pricingMode: "variants",
      variants: [
        { id: `v-${Date.now()}-1`, label: "Half", price: prev.variants[0]?.price || "" },
        { id: `v-${Date.now()}-2`, label: "Whole", price: prev.variants[1]?.price || "" },
      ],
    }));
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { id: `v-${Date.now()}`, label: "", price: "" },
      ],
    }));
  };

  const updateVariantRow = (
    idx: number,
    field: "label" | "price",
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      ),
    }));
  };

  const removeVariantRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormError(null);
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/menu/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json?.message || "Image upload failed.");
        return;
      }
      setForm((prev) => ({ ...prev, imageUrl: json.url || "" }));
    } catch {
      setFormError("Unable to upload image.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      productCode: form.productCode.trim().toUpperCase(),
      barcode: form.barcode.trim() || null,
      name: form.name.trim(),
      itemType: form.itemType,
      categorySlug: form.categorySlug,
      unit: form.unit,
      pricingMode: form.pricingMode,
      sellingPrice:
        form.pricingMode === "fixed" ? Number(form.sellingPrice) : 0,
      costPrice: form.costPrice.trim() === "" ? null : Number(form.costPrice),
      variants:
        form.pricingMode === "variants"
          ? form.variants.map(
              (v): ProductVariant => ({
                id: v.id,
                label: v.label.trim(),
                price: Number(v.price),
              })
            )
          : [],
      trackStock: form.trackStock,
      stockQty:
        form.trackStock && form.stockQty.trim() !== ""
          ? Number(form.stockQty)
          : null,
      lowStockThreshold:
        form.trackStock && form.lowStockThreshold.trim() !== ""
          ? Number(form.lowStockThreshold)
          : null,
      imageUrl: form.imageUrl.trim() || null,
      isAvailableToday: form.isAvailableToday,
    };

    if (!payload.name) {
      setFormError("Enter a product name.");
      return;
    }
    if (!payload.productCode) {
      setFormError("Enter a product code.");
      return;
    }
    if (
      payload.pricingMode === "fixed" &&
      (!form.sellingPrice.trim() || Number.isNaN(payload.sellingPrice) || payload.sellingPrice < 0)
    ) {
      setFormError("Enter a valid selling amount.");
      return;
    }
    if (payload.pricingMode === "variants") {
      if (payload.variants.length === 0) {
        setFormError("Add at least one portion/size variant.");
        return;
      }
      for (const v of payload.variants) {
        if (!v.label || Number.isNaN(v.price) || v.price < 0) {
          setFormError("Every variant needs a label and a valid amount.");
          return;
        }
      }
    }

    setSaving(true);
    try {
      const url = editingId
        ? `/api/menu/products/${editingId}`
        : "/api/menu/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setFormError(json?.message || "Failed to save product.");
        return;
      }

      if (json.source) setSource(json.source);
      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? json.product : p))
        );
      } else {
        setProducts((prev) => [json.product, ...prev]);
      }

      setModalOpen(false);
    } catch {
      setFormError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (product: MenuProduct) => {
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/menu/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailableToday: !product.isAvailableToday }),
      });
      const json = await res.json();
      if (res.ok && json.product) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? json.product : p))
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: MenuProduct) => {
    const confirmed = window.confirm(
      `Remove "${product.name}" (${product.productCode}) from menu?`
    );
    if (!confirmed) return;

    setBusyId(product.id);
    try {
      const res = await fetch(`/api/menu/products/${product.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
              Catalog · Product &amp; Amount Registration
            </p>
            <span className="rounded border border-[#E4E2DC] bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#6E6C66]">
              {source === "directus" ? "Directus Live" : "Local Store"}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            Menu Items
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Register Product</span>
        </button>
      </div>

      {/* Compact Stats Strip */}
      <div className="grid grid-cols-3 border border-[#E4E2DC] rounded-lg bg-white divide-x divide-[#E4E2DC]">
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Registered</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#141413]">
            {products.length}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Available Today</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#1E5C3A]">
            {availableCount}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-[#6E6C66]">Ubos / Sold Out</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#B8411D]">
            {products.length - availableCount}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#141413] text-white"
                : "border border-[#E4E2DC] bg-white text-[#4E4C47] hover:bg-[#FAF9F6]"
            }`}
          >
            All ({products.length})
          </button>
          {MENU_CATEGORIES.map((cat) => {
            const count = products.filter(
              (p) => p.categorySlug === cat.slug
            ).length;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "bg-[#141413] text-white"
                    : "border border-[#E4E2DC] bg-white text-[#4E4C47] hover:bg-[#FAF9F6]"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A8882]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, code, or barcode…"
                className="w-full rounded-md border border-[#E4E2DC] bg-white py-2 pl-8 pr-3 text-xs text-[#141413] placeholder:text-[#8A8882] outline-none focus:border-[#141413]"
              />
            </div>

            <div className="inline-flex rounded-md border border-[#E4E2DC] bg-white p-0.5 text-xs">
              {(
                [
                  { id: "all", label: "All Types" },
                  { id: "cooked", label: "Cooked" },
                  { id: "packaged", label: "Packaged / Retail" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedType(tab.id)}
                  className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    selectedType === tab.id
                      ? "bg-[#141413] text-white"
                      : "text-[#6E6C66] hover:text-[#141413]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#4E4C47] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-3.5 w-3.5 rounded-[3px] accent-[#141413] cursor-pointer"
            />
            <span>Show available today only</span>
          </label>
        </div>
      </div>

      {/* Products Table */}
      <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
                <th className="py-2.5 pl-5 pr-3 font-medium">Code</th>
                <th className="py-2.5 px-3 font-medium">Product</th>
                <th className="py-2.5 px-3 font-medium">Category</th>
                <th className="py-2.5 px-3 font-medium">Amount / Portions</th>
                <th className="py-2.5 px-3 font-medium">Cost</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                  Actions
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
                    No products match this filter.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const isBusy = busyId === product.id;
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
                              className="h-10 w-10 rounded-md border border-[#E4E2DC] object-cover shrink-0 bg-[#FAF9F6]"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E4E2DC] bg-[#FAF9F6] text-[#9E9B94] shrink-0"
                            >
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-[#141413] truncate">
                              {product.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#6E6C66]">
                              per {product.unit}
                              {product.trackStock
                                ? ` · Stock: ${product.stockQty ?? 0}`
                                : ""}
                              {product.barcode ? ` · ${product.barcode}` : ""}
                            </p>
                            {product.trackStock &&
                              product.stockQty !== null &&
                              product.lowStockThreshold !== null &&
                              product.stockQty <= product.lowStockThreshold && (
                                <span className="mt-1 inline-block rounded border border-[#F2CFC2] bg-[#FDF2EE] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B8411D]">
                                  LOW STOCK
                                </span>
                              )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#6E6C66] whitespace-nowrap">
                        {categoryNameMap.get(product.categorySlug) ??
                          product.categorySlug}
                      </td>
                      <td className="py-3 px-3">
                        {product.pricingMode === "variants" &&
                        product.variants.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {product.variants.map((v) => (
                              <span
                                key={v.id}
                                className="inline-flex items-center gap-1 rounded border border-[#E4E2DC] bg-[#FAF9F6] px-2 py-0.5 font-mono text-xs text-[#141413]"
                              >
                                <span className="text-[#6E6C66]">
                                  {v.label}
                                </span>
                                <span className="font-semibold">
                                  {formatPeso(v.price)}
                                </span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="font-mono text-xs font-semibold text-[#141413]">
                            {formatPeso(product.sellingPrice)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#6E6C66] whitespace-nowrap">
                        {product.costPrice !== null
                          ? formatPeso(product.costPrice)
                          : "—"}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleAvailability(product)}
                          className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                            product.isAvailableToday
                              ? "border-[#B7D6C4] bg-[#F2F9F5] text-[#1E5C3A] hover:bg-[#E4F2EA]"
                              : "border-[#F2CFC2] bg-[#FDF2EE] text-[#B8411D] hover:bg-[#FAE4DC]"
                          }`}
                        >
                          {product.isAvailableToday ? "AVAILABLE" : "UBOS"}
                        </button>
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="rounded p-1.5 text-[#6E6C66] hover:bg-[#ECEAE3] hover:text-[#141413] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(product)}
                            aria-label={`Delete ${product.name}`}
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

      {/* Register / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#E4E2DC] bg-white my-auto">
            <div className="flex items-center justify-between border-b border-[#E4E2DC] px-6 py-4">
              <div>
                <h2
                  id="product-modal-title"
                  className="text-base font-semibold text-[#141413]"
                >
                  {editingId ? "Edit Product & Amount" : "Register Product"}
                </h2>
                <p className="text-xs text-[#6E6C66]">
                  Configure menu item details, pricing mode, and portion amounts.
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

              {/* Product Image Upload */}
              <div className="flex items-center gap-4 rounded-md border border-[#E4E2DC] bg-[#FAF9F6] p-3">
                {form.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.imageUrl}
                    alt="Product preview"
                    className="h-14 w-14 rounded-md border border-[#E4E2DC] object-cover bg-white shrink-0"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md border border-dashed border-[#D6D3CB] bg-white text-[#9E9B94] shrink-0">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D6D3CB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#F6F5F1] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {uploadingImage ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Uploading…</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {form.imageUrl ? "Change image" : "Upload image"}
                          </span>
                        </>
                      )}
                    </button>

                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, imageUrl: "" }))
                        }
                        className="text-xs text-[#9A2E1B] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6E6C66]">
                    JPG, PNG, WEBP, or GIF up to 5MB.
                  </p>
                </div>
              </div>

              {/* Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pork Adobo, Chicken Tinola"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ULM-001"
                    value={form.productCode}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        productCode: e.target.value.toUpperCase(),
                      }))
                    }
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
              </div>

              {/* Product Type & Barcode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Product Type
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          itemType: "cooked",
                        }))
                      }
                      className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        form.itemType === "cooked"
                          ? "border-[#141413] bg-[#141413] text-white"
                          : "border-[#D6D3CB] bg-[#FAF9F6] text-[#4E4C47]"
                      }`}
                    >
                      Cooked / Kitchen
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          itemType: "packaged",
                          trackStock: true,
                          lowStockThreshold: prev.lowStockThreshold || "10",
                        }))
                      }
                      className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        form.itemType === "packaged"
                          ? "border-[#141413] bg-[#141413] text-white"
                          : "border-[#D6D3CB] bg-[#FAF9F6] text-[#4E4C47]"
                      }`}
                    >
                      Packaged / Retail
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Barcode (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Scan or type EAN/UPC"
                    value={form.barcode}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, barcode: e.target.value }))
                    }
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                  />
                </div>
              </div>

              {/* Category & Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Category
                  </label>
                  <select
                    value={form.categorySlug}
                    onChange={(e) =>
                      handleCategoryChange(e.target.value as CategorySlug)
                    }
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141413] mb-1">
                    Unit
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, unit: e.target.value }))
                    }
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing Mode Toggle */}
              <div className="border-t border-[#EFECE6] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#141413]">
                    Amount / Pricing Type
                  </span>
                  {form.pricingMode === "variants" && (
                    <button
                      type="button"
                      onClick={applyHalfWholePreset}
                      className="font-mono text-[11px] text-[#C84B24] hover:underline cursor-pointer"
                    >
                      Preset: Half / Whole
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, pricingMode: "fixed" }))
                    }
                    className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      form.pricingMode === "fixed"
                        ? "border-[#141413] bg-[#141413] text-white"
                        : "border-[#D6D3CB] bg-[#FAF9F6] text-[#4E4C47]"
                    }`}
                  >
                    Fixed Amount
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        pricingMode: "variants",
                        variants:
                          prev.variants.length > 0
                            ? prev.variants
                            : [
                                { id: `v-${Date.now()}-1`, label: "Half", price: "" },
                                { id: `v-${Date.now()}-2`, label: "Whole", price: "" },
                              ],
                      }))
                    }
                    className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      form.pricingMode === "variants"
                        ? "border-[#141413] bg-[#141413] text-white"
                        : "border-[#D6D3CB] bg-[#FAF9F6] text-[#4E4C47]"
                    }`}
                  >
                    Portions / Sizes (e.g. Half &amp; Whole)
                  </button>
                </div>

                {form.pricingMode === "fixed" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#141413] mb-1">
                        Selling Amount (₱)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="0.00"
                        value={form.sellingPrice}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            sellingPrice: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#141413] mb-1">
                        Cost Price (₱, optional)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={form.costPrice}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            costPrice: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {form.variants.map((variant, idx) => (
                      <div key={variant.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Portion (e.g. Half, Whole)"
                          value={variant.label}
                          onChange={(e) =>
                            updateVariantRow(idx, "label", e.target.value)
                          }
                          className="flex-1 rounded-md border border-[#D6D3CB] bg-white px-3 py-2 text-sm text-[#141413] outline-none focus:border-[#141413]"
                        />
                        <div className="relative w-32">
                          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-[#6E6C66]">
                            ₱
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={variant.price}
                            onChange={(e) =>
                              updateVariantRow(idx, "price", e.target.value)
                            }
                            className="w-full rounded-md border border-[#D6D3CB] bg-white py-2 pl-6 pr-2.5 font-mono text-sm text-[#141413] outline-none focus:border-[#141413]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeVariantRow(idx)}
                          disabled={form.variants.length <= 1}
                          aria-label="Remove variant"
                          className="rounded p-2 text-[#6E6C66] hover:bg-[#FDF2EE] hover:text-[#B8411D] disabled:opacity-30 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={addVariantRow}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#141413] hover:underline cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add portion / size
                      </button>

                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[#6E6C66]">
                          Est. Cost (₱):
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Optional"
                          value={form.costPrice}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              costPrice: e.target.value,
                            }))
                          }
                          className="w-24 rounded-md border border-[#D6D3CB] bg-white px-2.5 py-1 font-mono text-xs text-[#141413] outline-none focus:border-[#141413]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Stock & Availability */}
              <div className="border-t border-[#EFECE6] pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isAvailableToday}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isAvailableToday: e.target.checked,
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#141413] cursor-pointer"
                    />
                    <span>Available today</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.trackStock}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          trackStock: e.target.checked,
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#141413] cursor-pointer"
                    />
                    <span>Track stock</span>
                  </label>
                </div>

                {form.trackStock && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs text-[#6E6C66]">Qty:</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={form.stockQty}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            stockQty: e.target.value,
                          }))
                        }
                        className="w-20 rounded-md border border-[#D6D3CB] bg-white px-2.5 py-1 font-mono text-xs text-[#141413] outline-none focus:border-[#141413]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs text-[#6E6C66]">Alert ≤</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="10"
                        value={form.lowStockThreshold}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            lowStockThreshold: e.target.value,
                          }))
                        }
                        className="w-16 rounded-md border border-[#D6D3CB] bg-white px-2 py-1 font-mono text-xs text-[#141413] outline-none focus:border-[#141413]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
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
                  <span>
                    {editingId ? "Save Changes" : "Register Product"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
