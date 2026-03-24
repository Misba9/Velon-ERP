import { DemoBookingForm } from "@/components/marketing/demo-booking-form";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { SITE_NAME, SITE_URL } from "@/lib/marketing/site-config";
import { PATHS } from "@/lib/paths";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Head from "next/head";
import Link from "next/link";

export default function DemoPage() {
  return (
    <>
      <Head>
        <title>{`Book a demo · ${SITE_NAME}`}</title>
        <meta
          name="description"
          content={`Schedule a ${SITE_NAME} walkthrough — POS, inventory, and dashboards.`}
        />
        <link rel="canonical" href={`${SITE_URL}/demo`} />
      </Head>
      <MarketingShell>
        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Book a live demo
              </h1>
              <p className="mt-4 text-lg text-muted-foreground">
                Share a few details and we&apos;ll reach out on WhatsApp to
                schedule a screen share. No commitment — just a clear look at how
                Velon ERP fits your workflow.
              </p>
            </div>
            <Card className="mx-auto mt-12 max-w-lg border-border/80 shadow-sm">
              <CardHeader>
                <CardTitle>Request a session</CardTitle>
                <CardDescription>
                  Typical demos run 25–30 minutes and cover POS, stock, and
                  reporting.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DemoBookingForm />
              </CardContent>
            </Card>
            <div className="mt-8 flex justify-center">
              <Button size="lg" asChild>
                <Link href={PATHS.business.signup}>Start Free Trial</Link>
              </Button>
            </div>
          </section>
        </main>
      </MarketingShell>
    </>
  );
}
