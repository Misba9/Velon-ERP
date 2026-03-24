import { OverviewChart } from "@/components/dashboard/overview-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Shield } from "lucide-react";

export default function AdminOverviewPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Platform admin
        </h1>
        <p className="text-muted-foreground">
          Environment-based access — tenants, subscriptions, and global
          configuration.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Platform health</CardTitle>
            <CardDescription>
              Sample metrics — connect your own Supabase views or edge
              functions.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <OverviewChart />
        </CardContent>
      </Card>
    </div>
  );
}
