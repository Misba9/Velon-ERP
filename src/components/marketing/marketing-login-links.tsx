import { MARKETING_LOGIN_LINKS } from "@/lib/paths";
import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

type Variant = "inline" | "stacked";

export function MarketingLoginLinks({
  className,
  variant = "inline",
}: {
  className?: string;
  variant?: Variant;
}) {
  const links = MARKETING_LOGIN_LINKS.filter((item) => item.href !== "/sales/login");

  if (variant === "stacked") {
    return (
      <ul className={cn("space-y-2 text-sm text-muted-foreground", className)}>
        {links.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="hover:text-foreground">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground",
        className
      )}
    >
      <span className="sr-only">Sign in: </span>
      {links.map((item, i) => (
        <Fragment key={item.href}>
          {i > 0 ? (
            <span className="text-border select-none" aria-hidden>
              ·
            </span>
          ) : null}
          <Link
            href={item.href}
            className="font-medium text-foreground/90 hover:text-foreground hover:underline underline-offset-4"
          >
            {item.label}
          </Link>
        </Fragment>
      ))}
    </p>
  );
}
