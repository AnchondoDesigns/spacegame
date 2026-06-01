import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { trainingWeekKey, weekLabel } from "@/lib/week";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogForm, type ResourceOption } from "./log-form";
import { CheckCircle2 } from "lucide-react";

export const metadata = { title: "Log Training" };

export default async function NewLogPage({
  searchParams,
}: {
  searchParams: Promise<{ resource?: string }>;
}) {
  const { resource } = await searchParams;
  const profile = await requireProfile();
  const supabase = await createClient();
  const thisWeek = trainingWeekKey();

  const [{ data: resources }, { data: existing }] = await Promise.all([
    supabase
      .from("resources")
      .select("id, title, estimated_minutes, categories(name)")
      .eq("is_published", true)
      .order("title"),
    supabase
      .from("training_logs")
      .select("id")
      .eq("user_id", profile.id)
      .eq("training_week", thisWeek),
  ]);

  const options: ResourceOption[] = (resources ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    minutes: r.estimated_minutes,
    category: (r.categories as { name?: string } | null)?.name ?? "Other",
  }));

  const alreadyLogged = (existing?.length ?? 0) > 0;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Log this week's training"
        description={weekLabel()}
      />

      {alreadyLogged && (
        <Card className="mb-6 border-success/30 bg-success/[0.06]">
          <CardContent className="flex items-center gap-3 p-4 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <span>
              You&apos;ve already met this week&apos;s requirement{" "}
              <Badge variant="success" className="ml-1">
                Complete
              </Badge>
              . Feel free to log another session below.
            </span>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-6">
          <LogForm
            options={options}
            defaultSignature={profile.full_name ?? ""}
            initialResourceId={
              resource && options.some((o) => o.id === resource) ? resource : ""
            }
          />
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Your signature and the submission time are recorded for compliance and
        cannot be edited after signing.
      </p>
    </div>
  );
}
