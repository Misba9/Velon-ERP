import { BusinessPanelLayout } from "@/components/business/business-panel-layout";

export default function BusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <BusinessPanelLayout>{children}</BusinessPanelLayout>;
}
