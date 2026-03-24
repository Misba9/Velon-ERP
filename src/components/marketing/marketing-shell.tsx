import {
  DEFAULT_WHATSAPP_PRESET,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/marketing/site-config";
import { PATHS } from "@/lib/paths";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { WhatsAppButton } from "./whatsapp-button";
import { WhatsAppFab } from "./whatsapp-fab";

const nav = [
  { href: PATHS.marketing.features, label: "Features" },
  { href: PATHS.marketing.pricing, label: "Pricing" },
  { href: PATHS.marketing.demo, label: "Demo" },
  { href: PATHS.marketing.contact, label: "Contact" },
] as const;

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,hsl(var(--primary)/0.18),transparent_50%),radial-gradient(ellipse_60%_50%_at_100%_0%,hsl(262_83%_58%/0.08),transparent)]"
        aria-hidden
      />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href={PATHS.marketing.home} className="flex flex-col gap-0.5">
            <span className="text-base font-bold tracking-tight">{SITE_NAME}</span>
            <span className="hidden text-[11px] text-muted-foreground sm:block">
              {SITE_TAGLINE.split(" — ")[0]}
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((item) => (
              <Button key={item.href} variant="ghost" size="sm" asChild>
                <Link href={item.href}>{item.label}</Link>
              </Button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <WhatsAppButton
              message={DEFAULT_WHATSAPP_PRESET}
              variant="outline"
              className="hidden sm:inline-flex h-9 px-3 text-xs"
            >
              WhatsApp
            </WhatsAppButton>
            <Button size="sm" variant="outline" asChild>
              <Link href={PATHS.business.login}>Pharmacy / Clinic Login</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={PATHS.business.signup}>Get started free</Link>
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-border/40 bg-muted/30 px-4 py-2 md:hidden">
          <nav className="flex w-full flex-wrap justify-center gap-1">
            {nav.map((item) => (
              <Button key={item.href} variant="ghost" size="sm" className="h-8 text-xs" asChild>
                <Link href={item.href}>{item.label}</Link>
              </Button>
            ))}
          </nav>
          <div className="flex justify-center border-t border-border/30 pt-2">
            <Button size="sm" variant="ghost" className="h-8 text-xs" asChild>
              <Link href={PATHS.business.login}>Pharmacy / Clinic Login</Link>
            </Button>
          </div>
        </div>
      </header>

      {children}

      <footer className="mt-auto border-t border-border/60 bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <p className="font-semibold">{SITE_NAME}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {SITE_TAGLINE}
              </p>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold">Product</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.marketing.features} className="hover:text-foreground">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.marketing.pricing} className="hover:text-foreground">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.marketing.demo} className="hover:text-foreground">
                    Book a demo
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold">Company</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.marketing.about} className="hover:text-foreground">
                    About
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.marketing.contact} className="hover:text-foreground">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.signup} className="hover:text-foreground">
                    Get started free
                  </Link>
                </li>
              </ul>
              <p className="mb-2 mt-4 text-sm font-semibold">Business login</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.business.login} className="hover:text-foreground">
                    Pharmacy / Clinic Login
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold">Talk to us</p>
              <WhatsAppButton message={DEFAULT_WHATSAPP_PRESET} variant="solid" className="w-full sm:w-auto">
                Message on WhatsApp
              </WhatsAppButton>
            </div>
          </div>

          <div className="mt-10 grid gap-8 border-t border-border/40 pt-10 sm:grid-cols-3">
            <div>
              <p className="mb-3 text-sm font-semibold">Business app</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.business.dashboard} className="hover:text-foreground">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.customers} className="hover:text-foreground">
                    Customers
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.inventory} className="hover:text-foreground">
                    Inventory
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.pos} className="hover:text-foreground">
                    POS
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.reports} className="hover:text-foreground">
                    Reports
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.billing} className="hover:text-foreground">
                    Billing
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.business.partners} className="hover:text-foreground">
                    Partners
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold">Admin</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.admin.dashboard} className="hover:text-foreground">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.admin.businesses} className="hover:text-foreground">
                    Businesses
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.admin.subscriptions} className="hover:text-foreground">
                    Subscriptions
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.admin.analytics} className="hover:text-foreground">
                    Analytics
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold">Partner with us</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href={PATHS.sales.signup} className="hover:text-foreground">
                    Become a Sales Partner
                  </Link>
                </li>
                <li>
                  <Link href={PATHS.sales.login} className="hover:text-foreground">
                    Sales Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <p className="mt-10 border-t border-border/40 pt-8 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
        </div>
      </footer>
      <WhatsAppFab />
    </div>
  );
}
