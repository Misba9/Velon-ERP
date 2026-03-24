import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { SignupForm } from "@/components/auth/signup-form";
import { Suspense } from "react";

export default function BusinessSignupPage() {
  return (
    <AuthPanelChrome>
      <Suspense fallback={<p className="text-center text-sm">Loading…</p>}>
        <SignupForm variant="business" />
      </Suspense>
    </AuthPanelChrome>
  );
}
