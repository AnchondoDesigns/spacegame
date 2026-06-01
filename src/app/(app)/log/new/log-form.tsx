"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, PenLine, ShieldCheck } from "lucide-react";
import { submitTrainingLog, type LogActionState } from "../actions";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label } from "@/components/ui/input";

export type ResourceOption = {
  id: string;
  title: string;
  minutes: number;
  category: string;
};

const OTHER = "__other__";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <PenLine className="h-4 w-4" />
      )}
      Sign &amp; submit
    </Button>
  );
}

export function LogForm({
  options,
  defaultSignature,
  initialResourceId = "",
}: {
  options: ResourceOption[];
  defaultSignature: string;
  initialResourceId?: string;
}) {
  const [state, formAction] = useActionState<LogActionState, FormData>(
    submitTrainingLog,
    null,
  );
  const [selected, setSelected] = useState(initialResourceId);
  const [description, setDescription] = useState("");

  // Group resource options by category for the dropdown.
  const grouped = useMemo(() => {
    const map = new Map<string, ResourceOption[]>();
    for (const o of options) {
      const arr = map.get(o.category) ?? [];
      arr.push(o);
      map.set(o.category, arr);
    }
    return [...map.entries()];
  }, [options]);

  const chosenMinutes = options.find((o) => o.id === selected)?.minutes;

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="resourceId">What did you study?</Label>
        <Select
          id="resourceId"
          name="resourceId"
          value={selected === OTHER ? OTHER : selected}
          onChange={(e) =>
            setSelected(e.target.value === OTHER ? OTHER : e.target.value)
          }
        >
          <option value="">Select a resource…</option>
          {grouped.map(([cat, items]) => (
            <optgroup key={cat} label={cat}>
              {items.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </optgroup>
          ))}
          <option value={OTHER}>Something else (not in the library)</option>
        </Select>
        {/* When "resourceId" is OTHER, blank it out so only customTitle is sent. */}
        {selected === OTHER && <input type="hidden" name="resourceId" value="" />}
      </div>

      {selected === OTHER && (
        <div>
          <Label htmlFor="customTitle">Resource name / source</Label>
          <Input
            id="customTitle"
            name="customTitle"
            placeholder="e.g. State compliance webinar, vendor training, book…"
          />
        </div>
      )}

      <div>
        <Label htmlFor="description">
          What did you learn? <span className="text-muted-foreground">(required)</span>
        </Label>
        <Textarea
          id="description"
          name="description"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Summarize the key takeaways and how you'll apply them in your role…"
        />
        <p className="mt-1 text-xs text-muted-foreground">
          {description.trim().length < 20
            ? `${Math.max(0, 20 - description.trim().length)} more characters needed`
            : `${description.trim().length} characters`}
        </p>
      </div>

      <div>
        <Label htmlFor="minutes">Time spent (minutes)</Label>
        <Input
          id="minutes"
          name="minutes"
          type="number"
          min={1}
          max={600}
          defaultValue={chosenMinutes ?? 60}
          key={chosenMinutes ?? "default"}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          The weekly goal is at least 60 minutes.
        </p>
      </div>

      <div className="rounded-lg border border-gold/30 bg-gold/[0.05] p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
          <ShieldCheck className="h-4 w-4 text-gold" />
          E-signature &amp; attestation
        </div>
        <label className="flex items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            name="attest"
            className="mt-0.5 h-4 w-4 rounded border-input accent-[var(--primary)]"
          />
          <span className="text-muted-foreground">
            I confirm I completed this training and that the description above is
            accurate and my own.
          </span>
        </label>
        <div className="mt-3">
          <Label htmlFor="signature">Type your full name to sign</Label>
          <Input
            id="signature"
            name="signature"
            defaultValue={defaultSignature}
            placeholder="Full name"
            className="font-display text-base italic"
          />
        </div>
      </div>

      {state?.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
