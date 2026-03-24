export type PosProductHit = {
  id: string;
  name: string;
  barcode: string | null;
  composition: string | null;
  suggestedPrice: number;
};

export type PosCartLine = {
  key: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

export type PosPaymentLine = {
  key: string;
  method: string;
  amount: number;
};
