import { publicEnv } from "@/config/env";

/** Public marketing + contact configuration (NEXT_PUBLIC_*). */

export const SITE_NAME = "Velon ERP";
export const SITE_TAGLINE =
  "Healthcare & pharmacy operations — inventory, POS, and insights in one place.";

export function getWhatsAppNumber(): string | null {
  const raw = publicEnv.marketing.whatsappNumber.replace(/\D/g, "");
  return raw.length >= 10 ? raw : null;
}

export function whatsAppLink(presetMessage: string): string | null {
  const num = getWhatsAppNumber();
  if (!num) return null;
  const text = encodeURIComponent(presetMessage);
  return `https://wa.me/${num}?text=${text}`;
}

export const DEFAULT_WHATSAPP_PRESET =
  "Hi! I'd like to learn more about Velon ERP for my clinic/pharmacy.";

export const SITE_URL = publicEnv.site.url;
