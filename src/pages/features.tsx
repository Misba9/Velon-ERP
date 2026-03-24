import { MarketingShell } from "@/components/marketing/marketing-shell";
import { SITE_NAME, SITE_URL } from "@/lib/marketing/site-config";
import { PATHS } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Head from "next/head";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  Handshake,
  LayoutDashboard,
  Package,
  ScanLine,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";

const items = [
  {
    icon: ScanLine,
    title: "Pharmacy POS",
    body: "Fast checkout with GST-aware lines, customers, and posted invoices that drive real metrics.",
  },
  {
    icon: Package,
    title: "Inventory & FIFO",
    body: "Batch-level stock, expiry tracking, reorder points, and alerts so nothing sits hidden on the shelf.",
  },
  {
    icon: BarChart3,
    title: "Dashboard & analytics",
    body: "Revenue trends, top sellers, and rule-based insights for demand hints and expiry risk.",
  },
  {
    icon: Bell,
    title: "Notifications",
    body: "Low stock, expiry windows, and subscription reminders — with realtime updates in the app.",
  },
  {
    icon: Users,
    title: "Patients & staff",
    body: "Role-based access for owners and staff with a clear, focused workspace per role.",
  },
  {
    icon: Handshake,
    title: "Partners & commissions",
    body: "Sales partner portal with leads, conversions, and commission tracking (Premium).",
  },
  {
    icon: Shield,
    title: "Secure by design",
    body: "Supabase Auth, row-level security, and tenant isolation for your business data.",
  },
  {
    icon: LayoutDashboard,
    title: "Subscriptions",
    body: "Starter, Pro, and Premium plans with Razorpay — scale features as you grow.",
  },
  {
    icon: Sparkles,
    title: "Smart suggestions",
    body: "Heuristic restock hints, expiry discount ideas, and week-over-week sales narratives — no heavy ML required.",
  },
];

export default function FeaturesPage() {
  const desc = `${SITE_NAME} — POS, pharmacy inventory, FIFO batches, partner program, billing, role-based access, and smart inventory insights.`;
  return (
    <>
      <Head>
        <title>{`Features · ${SITE_NAME}`}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={`${SITE_URL}/features`} />
        <meta property="og:title" content={`Features · ${SITE_NAME}`} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={`${SITE_URL}/features`} />
      </Head>
      <MarketingShell>
        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-medium text-primary">Product</p>
              <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
                Built for busy pharmacies & clinics
              </h1>
              <p className="mt-4 text-lg text-muted-foreground">
                One stack from shelf to settlement — operations your team will
                actually use every day.
              </p>
            </div>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((f) => (
                <Card
                  key={f.title}
                  className="border-border/80 bg-card/60 shadow-sm backdrop-blur-sm transition-shadow hover:shadow-md"
                >
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-lg">{f.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {f.body}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
            <div className="mt-16 flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild>
                <Link href={PATHS.business.signup}>Get Started Free</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href={PATHS.business.signup}>Start Free Trial</Link>
              </Button>
            </div>
          </section>
        </main>
      </MarketingShell>
    </>
  );
}
