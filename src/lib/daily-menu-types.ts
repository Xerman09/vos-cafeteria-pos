import type { CategorySlug } from "@/lib/menu-types";

export type MealPeriod = "all_day" | "breakfast" | "lunch" | "merienda";

export const MEAL_PERIODS: { value: MealPeriod; label: string }[] = [
  { value: "all_day", label: "All Day" },
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "merienda", label: "Merienda" },
];

export interface DailyMenuItem {
  id: string;
  menuDate: string; // YYYY-MM-DD
  mealPeriod: MealPeriod;
  productId: string;
  productCode: string;
  productName: string;
  categorySlug: CategorySlug;
  unit: string;
  imageUrl: string | null;
  plannedServings: number;
  soldServings: number;
  remainingServings: number;
  isActive: boolean;
  notes: string | null;
  updatedByName: string | null;
  updatedAt: string;
}

export interface DailyMenuInput {
  menuDate: string;
  mealPeriod: MealPeriod;
  productId: string;
  plannedServings: number;
  notes: string | null;
  isActive?: boolean;
}
