import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { LoginForm } from "@/components/auth/login-form";
import { Suspense } from "react";

export default function BusinessLoginPage() {
  return (
    <AuthPanelChrome>
      <Suspense
        fallback={
          <p className="text-center text-sm text-muted-foreground">Loading…</p>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthPanelChrome>
  );
}
