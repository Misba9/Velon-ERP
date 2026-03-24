/**
 * Public / client-safe environment (NEXT_PUBLIC_*).
 * Copy `env.example` to `.env.local` at the project root.
 *
 * @see https://supabase.com/dashboard/project/_/settings/api
 */

function numOr(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const publicEnv = {
  supabase: {
    /** Project URL — Dashboard → Settings → API → Project URL */
    url: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "",
    /** `anon` `public` key — safe for browser & middleware (RLS enforced) */
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "",
  },
  site: {
    /** Canonical URL for SEO, sitemap, Open Graph (no trailing slash) */
    url:
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "").trim() ||
      "https://velonerp.com",
  },
  marketing: {
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ?? "",
  },
  pos: {
    gstPercent: numOr(process.env.NEXT_PUBLIC_POS_GST_PERCENT, 12),
  },
  razorpay: {
    /** Shown to the browser for Checkout; often same as RAZORPAY_KEY_ID */
    publicKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ?? "",
  },
} as const;

/** True when URL + anon key are present (local dev may use http). */
export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = publicEnv.supabase;
  if (!url || !anonKey) return false;
  return (
    url.startsWith("https://") ||
    url.startsWith("http://127.0.0.1") ||
    url.startsWith("http://localhost")
  );
}
