import { AppProviders } from "@/components/providers/app-providers";
import { publicEnv } from "@/config/env";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const siteUrl = publicEnv.site.url.startsWith("http")
  ? publicEnv.site.url
  : "https://velonerp.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Velon ERP",
    template: "%s · Velon ERP",
  },
  description:
    "Velon ERP — healthcare & pharmacy operations: POS, FIFO inventory, analytics, partners, and subscriptions.",
  applicationName: "Velon ERP",
  authors: [{ name: "Velon ERP" }],
  creator: "Velon ERP",
  openGraph: {
    type: "website",
    siteName: "Velon ERP",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} min-h-screen font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
