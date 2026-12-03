export type CategorySlug =
  | "ulam"
  | "silog"
  | "kanin"
  | "sabaw"
  | "merienda"
  | "softdrinks"
  | "inumin"
  | "biscuits"
  | "junkfood"
  | "noodles"
  | "addons";

export type ProductItemType = "cooked" | "packaged";

export interface MenuCategory {
  slug: CategorySlug;
  name: string;
  defaultType: ProductItemType;
  defaultUnit: string;
}

export const MENU_CATEGORIES: MenuCategory[] = [
  { slug: "ulam", name: "Ulam (Viands)", defaultType: "cooked", defaultUnit: "serving" },
  { slug: "silog", name: "Silog & Meals", defaultType: "cooked", defaultUnit: "plate" },
  { slug: "kanin", name: "Kanin (Rice)", defaultType: "cooked", defaultUnit: "cup" },
  { slug: "sabaw", name: "Sabaw (Soup)", defaultType: "cooked", defaultUnit: "bowl" },
  { slug: "merienda", name: "Merienda", defaultType: "cooked", defaultUnit: "pc" },
  { slug: "softdrinks", name: "Softdrinks", defaultType: "packaged", defaultUnit: "bottle" },
  { slug: "inumin", name: "Water, Coffee & Juice", defaultType: "packaged", defaultUnit: "bottle" },
  { slug: "biscuits", name: "Biscuits & Bread", defaultType: "packaged", defaultUnit: "pack" },
  { slug: "junkfood", name: "Junk Food / Chips", defaultType: "packaged", defaultUnit: "pack" },
  { slug: "noodles", name: "Instant / Cup Noodles", defaultType: "packaged", defaultUnit: "cup" },
  { slug: "addons", name: "Add-ons & Supplies", defaultType: "packaged", defaultUnit: "pc" },
];

export const PRODUCT_UNITS = [
  "serving",
  "order",
  "plate",
  "bowl",
  "cup",
  "bottle",
  "can",
  "pack",
  "sachet",
  "pc",
  "box",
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
  barcode: string | null;
  name: string;
  itemType: ProductItemType;
  categorySlug: CategorySlug;
  unit: string;
  pricingMode: "fixed" | "variants";
  sellingPrice: number;
  costPrice: number | null;
  variants: ProductVariant[];
  trackStock: boolean;
  stockQty: number | null;
  lowStockThreshold: number | null;
  imageUrl: string | null;
  isAvailableToday: boolean;
  updatedAt: string;
}

export interface ProductInput {
  productCode: string;
  barcode: string | null;
  name: string;
  itemType: ProductItemType;
  categorySlug: CategorySlug;
  unit: string;
  pricingMode: "fixed" | "variants";
  sellingPrice: number;
  costPrice: number | null;
  variants: ProductVariant[];
  trackStock: boolean;
  stockQty: number | null;
  lowStockThreshold: number | null;
  imageUrl: string | null;
  isAvailableToday: boolean;
}
