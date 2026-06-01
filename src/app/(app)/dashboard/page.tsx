import Link from "next/link";
import {
  PenLine,
  Flame,
  CalendarCheck,
  Clock,
  CheckCircle2,
  CircleAlert,
  ArrowRight,
  Library,
} from "lucide-react";
import { requireProfile, isManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { trainingWeekKey, weekLabel, weekRangeShort, parseWeekKey } from "@/lib/week";
import { computeStreak, completionRate } from "@/lib/training";
import { formatMinutes } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/category-icon";
import { format } from "date-fns";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const thisWeek = trainingWeekKey();

  const [{ data: logs }, { data: resources }] = await Promise.all([
    supabase
      .from("training_logs")
      .select("id, training_week, description, minutes_spent, signed_at, custom_resource_title, resource_id, resources(title)")
      .eq("user_id", profile.id)
      .order("training_week", { ascending: false })
      .limit(60),
    supabase
      .from("resources")
      .select("id, title, type, estimated_minutes, summary, categories(name, slug, icon, color)")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const allLogs = logs ?? [];
  const weekKeys = allLogs.map((l) => l.training_week);
  const thisWeekDone = weekKeys.includes(thisWeek);
  const streak = computeStreak(weekKeys);
  const rate = completionRate(weekKeys);
  const totalMinutes = allLogs.reduce((sum, l) => sum + (l.minutes_spent ?? 0), 0);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${profile.full_name?.split(" ")[0] ?? "there"}`}
        description={weekLabel()}
      >
        {isManager(profile) && (
          <Button asChild variant="outline">
            <Link href="/admin">Team Overview</Link>
          </Button>
        )}
      </PageHeader>

      {/* This week status banner */}
      <Card
        className={
          thisWeekDone
            ? "mb-8 border-success/30 bg-success/[0.06]"
            : "mb-8 border-gold/40 bg-gold/[0.06]"
        }
      >
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {thisWeekDone ? (
              <CheckCircle2 className="mt-0.5 h-8 w-8 shrink-0 text-success" />
            ) : (
              <CircleAlert className="mt-0.5 h-8 w-8 shrink-0 text-gold" />
            )}
            <div>
              <h2 className="font-display text-lg font-semibold">
                {thisWeekDone
                  ? "This week's training is complete"
                  : "You haven't logged training this week"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {thisWeekDone
                  ? "Nice work. You can log additional sessions any time."
                  : "Dedicate an hour this week — log it any day before the week ends."}
              </p>
            </div>
          </div>
          <Button asChild size="lg" variant={thisWeekDone ? "outline" : "primary"}>
            <Link href="/log/new">
              <PenLine className="h-4 w-4" />
              {thisWeekDone ? "Log another" : "Log training"}
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Current streak"
          value={`${streak} ${streak === 1 ? "week" : "weeks"}`}
          hint="Consecutive weeks trained"
          icon={Flame}
          accent="gold"
        />
        <StatCard
          label="Completion"
          value={`${rate}%`}
          hint="Last 8 weeks"
          icon={CalendarCheck}
          accent={rate >= 75 ? "success" : "warning"}
        />
        <StatCard
          label="Sessions logged"
          value={allLogs.length}
          hint="All time"
          icon={CheckCircle2}
          accent="primary"
        />
        <StatCard
          label="Time invested"
          value={formatMinutes(totalMinutes)}
          hint="All time"
          icon={Clock}
          accent="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent activity */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent activity</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/log">
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {allLogs.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No training logged yet. Your first session is just a click away.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {allLogs.slice(0, 6).map((log) => {
                  const title =
                    (log.resources as { title?: string } | null)?.title ??
                    log.custom_resource_title ??
                    "Training session";
                  return (
                    <li key={log.id} className="flex items-start gap-3 py-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
                        <CalendarCheck className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{title}</p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {log.description}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <Badge variant="secondary">
                          {weekRangeShort(parseWeekKey(log.training_week))}
                        </Badge>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatMinutes(log.minutes_spent)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recommended resources */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recommended</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/resources">
                <Library className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {(resources ?? []).map((r) => {
              const cat = r.categories as
                | { name?: string; icon?: string; color?: string }
                | null;
              return (
                <Link
                  key={r.id}
                  href={`/resources/${r.id}`}
                  className="block rounded-lg border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="grid h-7 w-7 place-items-center rounded-md text-white"
                      style={{ backgroundColor: cat?.color ?? "var(--primary)" }}
                    >
                      <CategoryIcon name={cat?.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs text-muted-foreground">{cat?.name}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-medium">{r.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    ~{r.estimated_minutes} min
                  </p>
                </Link>
              );
            })}
            {(resources ?? []).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No resources yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        Training week starts Monday · {format(parseWeekKey(thisWeek), "MMM d, yyyy")}
      </p>
    </div>
  );
}
