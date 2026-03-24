import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Admin settings</CardTitle>
          <CardDescription>
            Platform configuration is environment-driven. Adjust secrets in your
            deployment — not in the database.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
