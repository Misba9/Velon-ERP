import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminAnalyticsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
          <CardDescription>
            Feature flags, maintenance mode, integrations, and usage analytics.
            Wire to your service layer when ready.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
