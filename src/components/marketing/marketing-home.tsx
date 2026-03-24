import {
  DEFAULT_WHATSAPP_PRESET,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/marketing/site-config";
import { PATHS } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Package,
  ScanLine,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  MarketingFadeItem,
  MarketingFadeStagger,
  MarketingHeroMotion,
} from "@/components/marketing/marketing-hero-motion";
import { WhatsAppButton } from "@/components/marketing/whatsapp-button";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: SITE_TAGLINE,
  url: SITE_URL,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "INR",
    description: "Contact for pricing — Starter, Pro, and Premium plans.",
  },
};

export function MarketingHome() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16 md:pb-28">
          <MarketingHeroMotion>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                Modern SaaS for healthcare retail
              </p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl md:leading-[1.1]">
                Run inventory, POS, and growth{" "}
                <span className="bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">
                  from one calm dashboard
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
                {SITE_TAGLINE}
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
                <Button size="lg" className="h-12 min-w-[180px] px-8 text-base" asChild>
                  <Link href={PATHS.business.signup}>
                    Get Started Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="h-12 min-w-[180px] text-base" asChild>
                  <Link href={PATHS.business.signup}>Start Free Trial</Link>
                </Button>
                <WhatsAppButton
                  message={DEFAULT_WHATSAPP_PRESET}
                  variant="outline"
                  className="h-12 min-w-[180px] justify-center text-base"
                >
                  Chat on WhatsApp
                </WhatsAppButton>
              </div>
            </div>
          </MarketingHeroMotion>

          <MarketingFadeStagger className="mx-auto mt-20 grid max-w-5xl gap-4 sm:grid-cols-3">
            {[
              { n: "30+", l: "Day sales window for insights" },
              { n: "FIFO", l: "Batch-aware stock logic" },
              { n: "RLS", l: "Tenant-safe Supabase data" },
            ].map((s, i) => (
              <MarketingFadeItem key={s.l} delayMs={i * 90}>
                <div className="rounded-2xl border border-border/60 bg-card/50 px-6 py-5 text-center shadow-sm backdrop-blur-sm dark:border-border/50 dark:bg-card/40">
                  <p className="text-2xl font-bold text-primary">{s.n}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.l}</p>
                </div>
              </MarketingFadeItem>
            ))}
          </MarketingFadeStagger>
        </section>

        <section className="border-y border-border/60 bg-muted/30 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-bold tracking-tight">
              Everything your counter and back office expect
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
              Designed like a product you&apos;d pay for — not a spreadsheet with
              a login.
            </p>
            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-border/80 bg-background/80 shadow-sm">
                <CardHeader>
                  <ScanLine className="mb-2 h-8 w-8 text-primary" />
                  <CardTitle>POS that posts cleanly</CardTitle>
                  <CardDescription>
                    Invoices flow into analytics and inventory — no double entry.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card className="border-border/80 bg-background/80 shadow-sm">
                <CardHeader>
                  <Package className="mb-2 h-8 w-8 text-primary" />
                  <CardTitle>Expiry-aware stock</CardTitle>
                  <CardDescription>
                    Batches, alerts, and hints so slow movers don&apos;t surprise
                    you at audit.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card className="border-border/80 bg-background/80 shadow-sm md:col-span-2 lg:col-span-1">
                <CardHeader>
                  <BarChart3 className="mb-2 h-8 w-8 text-primary" />
                  <CardTitle>Insights you can explain</CardTitle>
                  <CardDescription>
                    Week-over-week trends, top SKUs, and rule-based guidance — not
                    a black box.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card className="border-border/80 bg-background/80 shadow-sm md:col-span-2">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <Sparkles className="h-8 w-8 shrink-0 text-violet-600" />
                    <div>
                      <CardTitle>Smart helpers</CardTitle>
                      <CardDescription>
                        Restock suggestions from recent velocity, expiry risk callouts,
                        and subscription reminders — with realtime notifications in-app.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
              <Card className="border-border/80 bg-background/80 shadow-sm">
                <CardHeader>
                  <Shield className="mb-2 h-8 w-8 text-primary" />
                  <CardTitle>Roles & partners</CardTitle>
                  <CardDescription>
                    Owners, staff, admins, and a partner portal when you&apos;re
                    ready to scale distribution.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
            <div className="mt-12 flex justify-center">
              <Button size="lg" variant="secondary" asChild>
                <Link href={PATHS.business.signup}>Start Free Trial</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-8 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-violet-500/5 p-10 md:flex-row md:p-14">
            <div>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Ready when you are
              </h2>
              <p className="mt-3 max-w-md text-muted-foreground">
                See pricing, book a walkthrough, or message us on WhatsApp — pick
                whatever fits how you buy software.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href={PATHS.business.signup}>Start Free Trial</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href={PATHS.business.signup}>Get Started Free</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-border/50 bg-muted/20 py-16">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 text-center sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Partner program
            </p>
            <h2 className="text-3xl font-bold tracking-tight">Earn with Velon ERP</h2>
            <p className="max-w-2xl text-muted-foreground">
              Refer pharmacies and clinics, track leads, and grow recurring earnings with a simple sales partner portal.
            </p>
            <Button size="lg" variant="outline" asChild>
              <Link href={PATHS.sales.signup}>Become a Partner</Link>
            </Button>
          </div>
        </section>
      </main>
    </>
  );
}
