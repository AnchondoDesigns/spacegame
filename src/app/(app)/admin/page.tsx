import Link from "next/link";
import { Users, CheckCircle2, AlertTriangle, Flame, BarChart3 } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  trainingWeekKey,
  recentWeekKeys,
  weekRangeShort,
  parseWeekKey,
} from "@/lib/week";
import { computeStreak } from "@/lib/training";
import { initials, cn } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Team Overview" };

const WEEKS = 8;

export default async function AdminPage() {
  await requireManager();
  const supabase = await createClient();
  const thisWeek = trainingWeekKey();
  const weeks = recentWeekKeys(WEEKS); // most recent first
  const oldest = weeks[weeks.length - 1];

  const [{ data: profiles }, { data: logs }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, is_active")
      .eq("is_active", true)
      .order("full_name"),
    supabase
      .from("training_logs")
      .select("user_id, training_week")
      .gte("training_week", oldest),
  ]);

  const people = profiles ?? [];
  const logRows = logs ?? [];

  // Map user_id -> set of logged week keys (within window).
  const byUser = new Map<string, Set<string>>();
  for (const l of logRows) {
    const set = byUser.get(l.user_id) ?? new Set<string>();
    set.add(l.training_week);
    byUser.set(l.user_id, set);
  }

  const completedThisWeek = people.filter((p) =>
    byUser.get(p.id)?.has(thisWeek),
  ).length;
  const outstanding = people.length - completedThisWeek;
  const onStreak = people.filter((p) => computeStreak(byUser.get(p.id) ?? []) >= 2).length;

  return (
    <div>
      <PageHeader
        title="Team Overview"
        description="Weekly training compliance across the team. Green means the week was logged."
      >
        <Button asChild variant="outline">
          <Link href="/admin/reports">
            <BarChart3 className="h-4 w-4" /> Reports
          </Link>
        </Button>
      </PageHeader>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Team members" value={people.length} icon={Users} accent="primary" />
        <StatCard
          label="Completed this week"
          value={completedThisWeek}
          hint={`of ${people.length}`}
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          label="Outstanding"
          value={outstanding}
          hint="Not yet logged this week"
          icon={AlertTriangle}
          accent={outstanding > 0 ? "warning" : "success"}
        />
        <StatCard label="On a 2+ week streak" value={onStreak} icon={Flame} accent="gold" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compliance grid · last {WEEKS} weeks</CardTitle>
        </CardHeader>
        <CardContent>
          {people.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No active team members yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="sticky left-0 bg-card px-2 py-2 text-left font-medium">
                      Team member
                    </th>
                    {weeks
                      .slice()
                      .reverse()
                      .map((w) => (
                        <th key={w} className="px-2 py-2 text-center font-medium whitespace-nowrap">
                          {weekRangeShort(parseWeekKey(w))}
                          {w === thisWeek && (
                            <span className="ml-1 text-[0.6rem] text-primary">now</span>
                          )}
                        </th>
                      ))}
                    <th className="px-2 py-2 text-center font-medium">Streak</th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((p) => {
                    const set = byUser.get(p.id) ?? new Set<string>();
                    const streak = computeStreak(set);
                    return (
                      <tr key={p.id} className="border-t border-border">
                        <td className="sticky left-0 bg-card px-2 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-[0.65rem] font-semibold text-accent-foreground">
                              {initials(p.full_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {p.full_name ?? p.email}
                              </p>
                              {p.role === "manager" && (
                                <span className="text-[0.65rem] text-gold">Manager</span>
                              )}
                            </div>
                          </div>
                        </td>
                        {weeks
                          .slice()
                          .reverse()
                          .map((w) => {
                            const done = set.has(w);
                            return (
                              <td key={w} className="px-2 py-2.5 text-center">
                                <span
                                  className={cn(
                                    "inline-block h-5 w-5 rounded-md",
                                    done
                                      ? "bg-success/80"
                                      : w === thisWeek
                                        ? "bg-gold/30 ring-1 ring-gold/50"
                                        : "bg-secondary",
                                  )}
                                  title={done ? "Logged" : "Not logged"}
                                />
                              </td>
                            );
                          })}
                        <td className="px-2 py-2.5 text-center">
                          <Badge variant={streak >= 2 ? "gold" : "secondary"}>
                            {streak}w
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
