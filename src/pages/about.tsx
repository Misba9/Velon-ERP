import { MarketingShell } from "@/components/marketing/marketing-shell";
import { SITE_NAME, SITE_URL } from "@/lib/marketing/site-config";
import Head from "next/head";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PATHS } from "@/lib/paths";

export default function AboutPage() {
  return (
    <>
      <Head>
        <title>About · {SITE_NAME}</title>
        <meta
          name="description"
          content={`About ${SITE_NAME} — product-led healthcare and pharmacy operations software.`}
        />
        <link rel="canonical" href={`${SITE_URL}/about`} />
      </Head>
      <MarketingShell>
        <main className="flex-1">
          <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              About {SITE_NAME}
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              We build calm, reliable software for pharmacies and clinics — POS,
              FIFO inventory, analytics, and partner workflows — so teams spend
              less time on spreadsheets and more time with customers.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href={PATHS.business.signup}>Get started free</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href={PATHS.marketing.contact}>Contact</Link>
              </Button>
            </div>
          </section>
        </main>
      </MarketingShell>
    </>
  );
}
