import { DEFAULT_WHATSAPP_PRESET, whatsAppLink } from "@/lib/marketing/site-config";
import { MessageCircle } from "lucide-react";
import Link from "next/link";

export function WhatsAppFab() {
  const href = whatsAppLink(DEFAULT_WHATSAPP_PRESET);
  if (!href) return null;

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg ring-4 ring-background transition-transform hover:scale-105 hover:bg-[#20bd5a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="h-7 w-7" />
    </Link>
  );
}
