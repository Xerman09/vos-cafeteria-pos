export type StockMovementType = "stock_in" | "adjustment" | "spoilage";

export interface StockMovement {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  unit: string;
  movementType: StockMovementType;
  qtyChange: number;
  qtyBefore: number;
  qtyAfter: number;
  unitCost: number | null;
  totalCost: number | null;
  supplier: string | null;
  referenceNo: string | null;
  notes: string | null;
  recordedById: number | null;
  recordedByName: string;
  createdAt: string;
}

export interface StockInInput {
  productId: string;
  qtyAdded: number;
  unitCost: number | null;
  updateProductCost: boolean;
  supplier: string | null;
  referenceNo: string | null;
  notes: string | null;
}
