import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminSubscriptionsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Subscriptions</CardTitle>
          <CardDescription>
            Platform-wide subscription overview, Razorpay reconciliation, and
            plan analytics.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
