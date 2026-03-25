import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { BusinessSignupWithQuery } from "@/components/auth/business-signup-with-query";
import { Suspense } from "react";

export default function BusinessSignupPage() {
  return (
    <AuthPanelChrome>
      <Suspense fallback={<p className="text-center text-sm">Loading…</p>}>
        <BusinessSignupWithQuery />
      </Suspense>
    </AuthPanelChrome>
  );
}
