import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PATHS } from "@/lib/paths";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function BusinessSubscriptionPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Subscription
        </h1>
        <p className="text-muted-foreground">
          Manage your plan, renewals, and payment method in billing.
        </p>
      </div>
      <Card className="border-amber-500/30 bg-amber-500/[0.06]">
        <CardHeader className="flex flex-row items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-400" />
          <div>
            <CardTitle className="text-lg">Keep full access</CardTitle>
            <CardDescription>
              If your plan expired, renew from billing to restore POS, inventory,
              and reports.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={PATHS.business.billing}>Open billing</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={PATHS.marketing.pricing}>View pricing</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
