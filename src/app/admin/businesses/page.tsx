import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminBusinessesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Businesses</CardTitle>
          <CardDescription>
            Cross-tenant directory, onboarding, and tenant lifecycle. Restricted
            to super admins.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
