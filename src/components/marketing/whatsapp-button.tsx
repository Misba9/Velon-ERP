import { whatsAppLink } from "@/lib/marketing/site-config";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";
import Link from "next/link";

export function WhatsAppButton({
  message,
  className,
  children,
  variant = "solid",
}: {
  message: string;
  className?: string;
  children: React.ReactNode;
  variant?: "solid" | "outline" | "ghost";
}) {
  const href = whatsAppLink(message);
  if (!href) {
    return (
      <span
        className={cn(
          "inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground",
          className
        )}
        title="Set NEXT_PUBLIC_WHATSAPP_NUMBER in .env.local"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp (configure number)
      </span>
    );
  }

  const styles =
    variant === "solid"
      ? "bg-[#25D366] text-white hover:bg-[#20bd5a] shadow-sm"
      : variant === "outline"
        ? "border border-[#25D366]/50 text-[#128C7E] hover:bg-[#25D366]/10"
        : "text-[#128C7E] hover:bg-[#25D366]/10";

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
        styles,
        className
      )}
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      {children}
    </Link>
  );
}
