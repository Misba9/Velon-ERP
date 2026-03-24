import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Reports</CardTitle>
          <CardDescription>
            CRM, sales, and operational reports. Expand with your pipelines in
            PostgreSQL.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
