import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { PartnerLoginForm } from "@/components/auth/partner-login-form";
import { Suspense } from "react";

export default function SalesLoginPage() {
  return (
    <AuthPanelChrome>
      <Suspense
        fallback={
          <p className="text-center text-sm text-muted-foreground">Loading…</p>
        }
      >
        <PartnerLoginForm />
      </Suspense>
    </AuthPanelChrome>
  );
}
