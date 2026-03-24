"use client";

import { whatsAppLink } from "@/lib/marketing/site-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = [
      "Hi Velon ERP team,",
      topic && `Subject: ${topic}`,
      message,
      "",
      `— ${name}`,
      email && `Email: ${email}`,
    ]
      .filter(Boolean)
      .join("\n");
    const href = whatsAppLink(text);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
  }

  const canSubmit = Boolean(whatsAppLink("x"));

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="c-name">Name</Label>
          <Input
            id="c-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="c-email">Email</Label>
          <Input
            id="c-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="c-topic">Topic</Label>
        <Input
          id="c-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Sales, support, partnership…"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="c-msg">Message</Label>
        <textarea
          id="c-msg"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          rows={4}
          className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <Button type="submit" disabled={!canSubmit}>
        {canSubmit ? "Send on WhatsApp" : "WhatsApp not configured"}
      </Button>
    </form>
  );
}
