"use client";

import { whatsAppLink } from "@/lib/marketing/site-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function DemoBookingForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState("");
  const [note, setNote] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const lines = [
      "Hi! I'd like to book a Velon ERP demo.",
      name && `Name: ${name}`,
      email && `Email: ${email}`,
      org && `Organization: ${org}`,
      note && `Preferred time / notes: ${note}`,
    ].filter(Boolean);
    const href = whatsAppLink(lines.join("\n"));
    if (href) window.open(href, "_blank", "noopener,noreferrer");
  }

  const canSubmit = Boolean(whatsAppLink("test"));

  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="demo-name">Name</Label>
        <Input
          id="demo-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="demo-email">Work email</Label>
        <Input
          id="demo-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="demo-org">Clinic / pharmacy name</Label>
        <Input
          id="demo-org"
          value={org}
          onChange={(e) => setOrg(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="demo-note">Preferred times or questions</Label>
        <textarea
          id="demo-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={!canSubmit}>
        {canSubmit ? "Send via WhatsApp" : "Configure WhatsApp number first"}
      </Button>
      {!canSubmit ? (
        <p className="text-center text-xs text-muted-foreground">
          Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_WHATSAPP_NUMBER</code>{" "}
          to enable booking.
        </p>
      ) : null}
    </form>
  );
}
