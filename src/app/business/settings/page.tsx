import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/server";
import { getRoleForUser } from "@/lib/supabase/profile";
import { ROLE_LABELS } from "@/types/roles";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <p className="text-sm text-muted-foreground">Loading settings…</p>
      </div>
    );
  }

  const role = await getRoleForUser(supabase, user);
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    "—";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Account details from Supabase Auth and the{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">users</code>{" "}
          /{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">profiles</code>{" "}
          tables.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Signed-in user</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-medium text-muted-foreground">Email</p>
            <p>{user.email ?? "—"}</p>
          </div>
          <Separator />
          <div>
            <p className="font-medium text-muted-foreground">Display name</p>
            <p>{displayName}</p>
          </div>
          <Separator />
          <div>
            <p className="font-medium text-muted-foreground">Role (database)</p>
            <p>{ROLE_LABELS[role ?? "business_owner"]}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
