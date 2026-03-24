import { ContactForm } from "@/components/marketing/contact-form";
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

export default function ContactPage() {
  return (
    <>
      <Head>
        <title>{`Contact · ${SITE_NAME}`}</title>
        <meta
          name="description"
          content={`Contact ${SITE_NAME} — sales, support, and partnerships.`}
        />
        <link rel="canonical" href={`${SITE_URL}/contact`} />
      </Head>
      <MarketingShell>
        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-xl text-center">
              <h1 className="text-4xl font-bold tracking-tight">Contact us</h1>
              <p className="mt-4 text-muted-foreground">
                Prefer WhatsApp? Use the button in the corner or footer.
                Otherwise, send us a structured message we can reply to on chat.
              </p>
            </div>
            <Card className="mx-auto mt-12 max-w-lg border-border/80 shadow-sm">
              <CardHeader>
                <CardTitle>Message the team</CardTitle>
                <CardDescription>
                  We&apos;ll open WhatsApp with your details so nothing gets lost.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ContactForm />
              </CardContent>
            </Card>
            <div className="mt-8 flex justify-center">
              <Button size="lg" asChild>
                <Link href={PATHS.business.signup}>Get Started Free</Link>
              </Button>
            </div>
          </section>
        </main>
      </MarketingShell>
    </>
  );
}
