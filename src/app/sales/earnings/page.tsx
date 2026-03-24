import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PartnerEarningsPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Earnings
        </h1>
        <p className="text-muted-foreground">
          Detailed payout history and statements will appear here as you scale
          the partner program.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Coming soon</CardTitle>
          <CardDescription>
            Commission detail views are summarized on the partner overview for
            now.
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6">
          <Button variant="outline" asChild>
            <Link href="/sales/dashboard">Back to overview</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
