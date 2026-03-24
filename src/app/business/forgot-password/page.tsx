import { AuthPanelChrome } from "@/components/auth/auth-panel-chrome";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your Velon ERP account password via email.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthPanelChrome>
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Forgot password</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We&apos;ll email you a link to reset your password.
          </p>
        </div>
        <ForgotPasswordForm />
        <p className="text-center text-sm text-muted-foreground">
          <Link href="/business/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthPanelChrome>
  );
}
