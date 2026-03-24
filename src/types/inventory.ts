export type ProductRow = {
  id: string;
  name: string;
  composition: string | null;
  schedule_type: string | null;
};

export type SupplierRow = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
};

export type InventoryBatchRow = {
  id: string;
  product_id: string;
  batch_no: string;
  expiry_date: string | null;
  quantity: number;
  purchase_price: number;
  selling_price: number;
  reorder_point: number;
  supplier_id: string | null;
  created_at: string;
  updated_at: string;
  product_name: string;
  composition: string | null;
  schedule_type: string | null;
  supplier_name: string | null;
  supplier_phone: string | null;
};

export type ExpiryFilter = "all" | "expired" | "d30" | "d60" | "d90";
export type StockFilter = "all" | "out" | "low" | "ok";
