import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PricingPlanCheckout } from "@/components/marketing/pricing-plan-checkout";
import { SITE_NAME, SITE_URL } from "@/lib/marketing/site-config";
import { PATHS } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import Head from "next/head";
import Link from "next/link";

export default function PricingPage() {
  const desc = `Simple plans for ${SITE_NAME} — Starter, Pro, and Premium with POS, inventory, analytics, and partner modules.`;
  return (
    <>
      <Head>
        <title>{`Pricing · ${SITE_NAME}`}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={`${SITE_URL}/pricing`} />
        <meta property="og:title" content={`Pricing · ${SITE_NAME}`} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={`${SITE_URL}/pricing`} />
      </Head>
      <MarketingShell>
        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Pricing that scales with you
              </h1>
              <p className="mt-4 text-lg text-muted-foreground">
                Pick a plan, create your account, then continue to secure Razorpay payment.
                After payment, you land in your business dashboard.
              </p>
            </div>

            <div className="mt-16">
              <PricingPlanCheckout />
            </div>
            <div className="mx-auto mt-12 max-w-2xl space-y-4 text-center">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-5 text-left">
                <p className="text-sm font-semibold">Billing terms</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={PATHS.business.signup}>Buy Plan (Monthly)</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={PATHS.business.signup}>Buy Plan (1 Year)</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={PATHS.business.signup}>Buy Plan (2 Years)</Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={PATHS.business.signup}>Buy Plan (3 Years)</Link>
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Billing options include monthly and long-term plans. Need a custom rollout for a chain?{" "}
                <Link
                  href={PATHS.marketing.contact}
                  className="font-medium text-primary hover:underline"
                >
                  Contact us
                </Link>
                .
              </p>
              <p className="text-sm text-muted-foreground">
                Flow: Pricing → business signup → Razorpay payment → business dashboard.
              </p>
            </div>
          </section>
        </main>
      </MarketingShell>
    </>
  );
}
