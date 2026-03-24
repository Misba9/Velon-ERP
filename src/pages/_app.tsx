import { AppProviders } from "@/components/providers/app-providers";
import "@/app/globals.css";
import type { AppProps } from "next/app";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export default function MarketingApp({ Component, pageProps }: AppProps) {
  return (
    <div className={`${inter.variable} min-h-screen font-sans antialiased`}>
      <AppProviders>
        <Component {...pageProps} />
      </AppProviders>
    </div>
  );
}
