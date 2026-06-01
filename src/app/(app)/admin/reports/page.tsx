import { format } from "date-fns";
import { BadgeCheck, Clock, Filter, Printer } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseWeekKey, weekRangeShort } from "@/lib/week";
import { formatMinutes } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { ExportButton, type ReportRow } from "./export-button";
import { AckForm } from "./ack-form";

export const metadata = { title: "Compliance Reports" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; user?: string }>;
}) {
  const { from, to, user } = await searchParams;
  await requireManager();
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("is_active", true)
    .order("full_name");

  let query = supabase
    .from("training_logs")
    .select(
      "id, training_week, description, minutes_spent, signature_name, signed_at, custom_resource_title, user_id, resources(title), profiles(full_name, email), log_reviews(id)",
    )
    .order("signed_at", { ascending: false });

  if (from) query = query.gte("training_week", from);
  if (to) query = query.lte("training_week", to);
  if (user) query = query.eq("user_id", user);

  const { data: logs } = await query;
  const all = logs ?? [];

  const rows: ReportRow[] = all.map((l) => {
    const prof = l.profiles as { full_name?: string; email?: string } | null;
    const reviewed = ((l.log_reviews as unknown[]) ?? []).length > 0;
    return {
      name: prof?.full_name ?? "—",
      email: prof?.email ?? "",
      week: weekRangeShort(parseWeekKey(l.training_week)),
      resource:
        (l.resources as { title?: string } | null)?.title ??
        l.custom_resource_title ??
        "—",
      description: l.description,
      minutes: l.minutes_spent,
      signature: l.signature_name,
      signedAt: format(new Date(l.signed_at), "yyyy-MM-dd HH:mm"),
      reviewed: reviewed ? "Yes" : "No",
    };
  });

  const totalMinutes = all.reduce((s, l) => s + (l.minutes_spent ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Compliance Reports"
        description="Filter the auditable training record and export it for inspections."
      >
        <ExportButton rows={rows} />
      </PageHeader>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="user">Team member</Label>
              <Select id="user" name="user" defaultValue={user ?? ""}>
                <option value="">Everyone</option>
                {(profiles ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name ?? p.email}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="from">From week</Label>
              <Input id="from" name="from" type="date" defaultValue={from ?? ""} />
            </div>
            <div>
              <Label htmlFor="to">To week</Label>
              <Input id="to" name="to" type="date" defaultValue={to ?? ""} />
            </div>
            <Button type="submit" variant="secondary">
              <Filter className="h-4 w-4" /> Apply filters
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mb-4 flex flex-wrap gap-3 text-sm text-muted-foreground">
        <Badge variant="secondary">{all.length} entries</Badge>
        <Badge variant="secondary">
          <Clock className="h-3 w-3" /> {formatMinutes(totalMinutes)} total
        </Badge>
      </div>

      {all.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            No training entries match these filters.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {all.map((l) => {
            const prof = l.profiles as { full_name?: string; email?: string } | null;
            const reviewed = ((l.log_reviews as unknown[]) ?? []).length > 0;
            const resource =
              (l.resources as { title?: string } | null)?.title ??
              l.custom_resource_title ??
              "Training session";
            return (
              <Card key={l.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{prof?.full_name ?? prof?.email}</span>
                      <Badge variant="secondary">
                        {weekRangeShort(parseWeekKey(l.training_week))}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {formatMinutes(l.minutes_spent)}
                      </span>
                      {reviewed && (
                        <Badge variant="success">
                          <BadgeCheck className="h-3 w-3" /> Reviewed
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(l.signed_at), "MMM d, yyyy · h:mm a")}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium text-primary">{resource}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">
                    {l.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">
                      Signed{" "}
                      <span className="font-display italic text-foreground">
                        {l.signature_name}
                      </span>
                    </span>
                    {!reviewed && <AckForm logId={l.id} />}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <Printer className="h-3.5 w-3.5" />
        Tip: use your browser&apos;s Print → Save as PDF for a printable report, or export CSV above.
      </p>
    </div>
  );
}
