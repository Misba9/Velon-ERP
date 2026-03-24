import { SalesPanelLayout } from "@/components/sales/sales-panel-layout";

export default function SalesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SalesPanelLayout>{children}</SalesPanelLayout>;
}
