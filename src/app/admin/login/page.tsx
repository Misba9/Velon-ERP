import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { Suspense } from "react";

export default function AdminLoginPage() {
  return (
    <AuthPanelChrome>
      <Suspense
        fallback={
          <p className="text-center text-sm text-muted-foreground">Loading…</p>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </AuthPanelChrome>
  );
}
