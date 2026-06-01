import Link from "next/link";
import { format } from "date-fns";
import {
  PenLine,
  CheckCircle2,
  Clock,
  BadgeCheck,
  CalendarDays,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseWeekKey, weekLabel } from "@/lib/week";
import { formatMinutes } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "My Training History" };

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ logged?: string }>;
}) {
  const { logged } = await searchParams;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: logs } = await supabase
    .from("training_logs")
    .select(
      "id, training_week, description, minutes_spent, signature_name, signed_at, custom_resource_title, resources(title), log_reviews(id, note, acknowledged_at)",
    )
    .eq("user_id", profile.id)
    .order("signed_at", { ascending: false });

  const all = logs ?? [];

  return (
    <div>
      <PageHeader
        title="My training history"
        description="Every session you've logged, with signatures and manager sign-offs."
      >
        <Button asChild>
          <Link href="/log/new">
            <PenLine className="h-4 w-4" />
            Log training
          </Link>
        </Button>
      </PageHeader>

      {logged && (
        <Card className="mb-6 border-success/30 bg-success/[0.06]">
          <CardContent className="flex items-center gap-3 p-4 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <span>Training logged and signed. Thanks for keeping the team compliant!</span>
          </CardContent>
        </Card>
      )}

      {all.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <CalendarDays className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
            <p className="text-muted-foreground">
              No training logged yet. Start your record today.
            </p>
            <Button asChild className="mt-4">
              <Link href="/log/new">Log your first session</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {all.map((log) => {
            const title =
              (log.resources as { title?: string } | null)?.title ??
              log.custom_resource_title ??
              "Training session";
            const reviews = (log.log_reviews as { id: string; note: string | null; acknowledged_at: string }[]) ?? [];
            const acked = reviews.length > 0;
            return (
              <Card key={log.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {weekLabel(parseWeekKey(log.training_week))}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {formatMinutes(log.minutes_spent)}
                    </span>
                    {acked && (
                      <Badge variant="success">
                        <BadgeCheck className="h-3 w-3" /> Reviewed
                      </Badge>
                    )}
                  </div>

                  <h3 className="mt-3 font-display text-lg font-semibold">{title}</h3>
                  <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">
                    {log.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>
                      Signed{" "}
                      <span className="font-display italic text-foreground">
                        {log.signature_name}
                      </span>
                    </span>
                    <span>{format(new Date(log.signed_at), "MMM d, yyyy · h:mm a")}</span>
                  </div>

                  {acked && reviews[0].note && (
                    <p className="mt-3 rounded-md bg-secondary/60 p-3 text-sm">
                      <span className="font-medium">Manager note: </span>
                      {reviews[0].note}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
