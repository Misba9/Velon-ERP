"use client";

import { convertPartnerLead } from "@/lib/actions/partner-leads";
import type { PartnerLeadRow } from "@/lib/supabase/partner-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ConvertLeadDialog({ lead }: { lead: PartnerLeadRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setError(null);
    setPending(true);
    const businessId = String(formData.get("business_id") ?? "");
    const dealValue = String(formData.get("deal_value") ?? "");
    const res = await convertPartnerLead(
      lead.id,
      businessId,
      dealValue.trim() || null
    );
    setPending(false);
    if ("error" in res && res.error) {
      setError(res.error);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Convert
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form action={onSubmit}>
          <DialogHeader>
            <DialogTitle>Convert {lead.name}</DialogTitle>
            <DialogDescription>
              Enter the referred business UUID (from the clinic admin). We record
              a commission row: <strong>10%</strong> of deal value, or a flat{" "}
              <strong>₹2,500</strong> if no deal amount.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="conv-bid">Business ID *</Label>
              <Input
                id="conv-bid"
                name="business_id"
                required
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="font-mono text-xs"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="conv-deal">Deal value (INR)</Label>
              <Input
                id="conv-deal"
                name="deal_value"
                type="number"
                min={0}
                step={1}
                placeholder={
                  lead.deal_value != null
                    ? String(lead.deal_value)
                    : "Optional override"
                }
                defaultValue={
                  lead.deal_value != null ? String(lead.deal_value) : undefined
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Converting…" : "Record conversion"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
