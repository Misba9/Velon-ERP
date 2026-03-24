import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function CustomersPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Customers</CardTitle>
          <CardDescription>
            Connect this module to your Supabase `patients` / customers table and
            Row Level Security policies.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
