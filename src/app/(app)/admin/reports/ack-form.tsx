"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { BadgeCheck, Loader2 } from "lucide-react";
import { acknowledgeLog } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function AckSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending}>
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <BadgeCheck className="h-3.5 w-3.5" />
      )}
      Mark reviewed
    </Button>
  );
}

export function AckForm({ logId }: { logId: string }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <BadgeCheck className="h-3.5 w-3.5" /> Review &amp; sign off
      </Button>
    );
  }

  return (
    <form action={acknowledgeLog} className="flex flex-1 items-center gap-2">
      <input type="hidden" name="log_id" value={logId} />
      <Input
        name="note"
        placeholder="Optional note to the team member…"
        className="h-8 flex-1"
      />
      <AckSubmit />
    </form>
  );
}
