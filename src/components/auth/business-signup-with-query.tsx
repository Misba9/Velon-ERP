"use client";

import { SignupForm } from "@/components/auth/signup-form";
import { PATHS } from "@/lib/paths";
import { useSearchParams } from "next/navigation";

export function BusinessSignupWithQuery() {
  const searchParams = useSearchParams();
  const checkout = searchParams?.get("checkout") === "1";
  return (
    <SignupForm
      variant="business"
      skipBusinessCreation={checkout}
      redirectPath={checkout ? PATHS.marketing.pricing : undefined}
    />
  );
}
