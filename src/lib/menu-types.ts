export type CategorySlug =
  | "ulam"
  | "silog"
  | "kanin"
  | "sabaw"
  | "merienda"
  | "inumin"
  | "addons";

export interface MenuCategory {
  slug: CategorySlug;
  name: string;
}

export const MENU_CATEGORIES: MenuCategory[] = [
  { slug: "ulam", name: "Ulam (Viands)" },
  { slug: "silog", name: "Silog & Meals" },
  { slug: "kanin", name: "Kanin (Rice)" },
  { slug: "sabaw", name: "Sabaw (Soup)" },
  { slug: "merienda", name: "Merienda" },
  { slug: "inumin", name: "Inumin (Drinks)" },
  { slug: "addons", name: "Add-ons" },
];

export const PRODUCT_UNITS = [
  "serving",
  "order",
  "cup",
  "plate",
  "bowl",
  "bottle",
  "can",
  "pc",
] as const;

export type ProductUnit = (typeof PRODUCT_UNITS)[number];

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface MenuProduct {
  id: string;
  productCode: string;
  name: string;
  categorySlug: CategorySlug;
  unit: string;
  pricingMode: "fixed" | "variants";
  sellingPrice: number;
  costPrice: number | null;
  variants: ProductVariant[];
  trackStock: boolean;
  stockQty: number | null;
  imageUrl: string | null;
  isAvailableToday: boolean;
  updatedAt: string;
}

export interface ProductInput {
  productCode: string;
  name: string;
  categorySlug: CategorySlug;
  unit: string;
  pricingMode: "fixed" | "variants";
  sellingPrice: number;
  costPrice: number | null;
  variants: ProductVariant[];
  trackStock: boolean;
  stockQty: number | null;
  imageUrl: string | null;
  isAvailableToday: boolean;
}
