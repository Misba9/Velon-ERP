import { daysUntilExpiry } from "@/lib/inventory-utils";

export type NotificationType =
  | "low_stock"
  | "expiry_alert"
  | "subscription_expiry";

export type DesiredNotification = {
  type: NotificationType;
  reference_key: string;
  title: string;
  body: string;
  action_href: string | null;
};

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

type BatchRow = {
  id: string;
  product_id: string;
  batch_no: string;
  quantity: number;
  reorder_point: number;
  expiry_date: string | null;
};

type ProductRow = { id: string; name: string };

type SubRow = {
  id: string;
  plan: string;
  status: string;
  expiry_date: string | null;
};

export function computeDesiredNotifications(
  batches: BatchRow[],
  products: ProductRow[],
  subscriptions: SubRow[]
): DesiredNotification[] {
  const names = new Map(products.map((p) => [p.id, p.name ?? "Product"]));
  const out: DesiredNotification[] = [];
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const expiryHorizon = addDays(now, 90);

  for (const b of batches) {
    const qty = Number(b.quantity);
    const rp = Number(b.reorder_point ?? 10);
    const pname = names.get(b.product_id) ?? "Product";

    if (qty > 0 && qty <= rp) {
      out.push({
        type: "low_stock",
        reference_key: `low_stock:${b.id}`,
        title: `Low stock: ${pname}`,
        body: `Batch ${b.batch_no} is at ${qty} units (reorder ≤ ${rp}).`,
        action_href: "/inventory",
      });
    }

    const exp = b.expiry_date;
    if (exp && qty > 0) {
      const expD = new Date(`${exp}T12:00:00Z`);
      if (expD <= expiryHorizon) {
        const dLeft = daysUntilExpiry(exp);
        const label =
          dLeft === null
            ? "expires soon"
            : dLeft < 0
              ? "expired"
              : `expires in ${dLeft} day${dLeft === 1 ? "" : "s"}`;
        out.push({
          type: "expiry_alert",
          reference_key: `expiry:${b.id}`,
          title: `Expiry alert: ${pname}`,
          body: `Batch ${b.batch_no} (${exp}) — ${label}.`,
          action_href: "/inventory",
        });
      }
    }
  }

  for (const s of subscriptions) {
    if (s.status !== "active" || !s.expiry_date) continue;
    const end = new Date(`${s.expiry_date}T23:59:59Z`);
    const warnUntil = addDays(now, 30);
    if (end <= warnUntil) {
      const daysLeft = Math.ceil(
        (end.getTime() - now.getTime()) / 86_400_000
      );
      const plan = (s.plan as string) ?? "plan";
      out.push({
        type: "subscription_expiry",
        reference_key: `subscription:${s.id}`,
        title:
          daysLeft < 0
            ? "Subscription expired"
            : "Subscription ending soon",
        body:
          daysLeft < 0
            ? `Your ${plan} subscription passed its end date (${s.expiry_date}). Renew to avoid interruptions.`
            : `Your ${plan} subscription ends on ${s.expiry_date} (~${daysLeft} day${daysLeft === 1 ? "" : "s"} left).`,
          action_href: "/billing",
      });
    }
  }

  return out;
}
