import { MarketingHome } from "@/components/marketing/marketing-home";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/marketing/site-config";
import Head from "next/head";

export default function HomePage() {
  return (
    <>
      <Head>
        <title>{`${SITE_NAME} — Healthcare & pharmacy operations`}</title>
        <meta name="description" content={SITE_TAGLINE} />
        <link rel="canonical" href={SITE_URL} />
        <meta property="og:title" content={`${SITE_NAME} — ${SITE_TAGLINE}`} />
        <meta property="og:description" content={SITE_TAGLINE} />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <MarketingShell>
        <MarketingHome />
      </MarketingShell>
    </>
  );
}
