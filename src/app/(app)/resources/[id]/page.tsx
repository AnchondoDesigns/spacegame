import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, ExternalLink, PenLine, Tag } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/category-icon";
import { Markdown } from "@/components/markdown";

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireProfile();
  const supabase = await createClient();

  const { data: r } = await supabase
    .from("resources")
    .select("*, categories(name, slug, icon, color)")
    .eq("id", id)
    .single();

  if (!r) notFound();

  const cat = r.categories as
    | { name?: string; slug?: string; icon?: string; color?: string }
    | null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={cat?.slug ? `/resources?category=${cat.slug}` : "/resources"}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to library
      </Link>

      <div className="mb-2 flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-white"
          style={{ backgroundColor: cat?.color ?? "var(--primary)" }}
        >
          <CategoryIcon name={cat?.icon} className="h-3.5 w-3.5" />
          {cat?.name}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />~{r.estimated_minutes} min
        </span>
      </div>

      <h1 className="font-display text-3xl font-semibold leading-tight">{r.title}</h1>
      {r.summary && <p className="mt-3 text-lg text-muted-foreground">{r.summary}</p>}

      {r.url && (
        <Button asChild variant="gold" className="mt-5">
          <a href={r.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" /> Open resource
          </a>
        </Button>
      )}

      {r.body_markdown && (
        <Card className="mt-6">
          <CardContent className="p-6 sm:p-8">
            <Markdown>{r.body_markdown}</Markdown>
          </CardContent>
        </Card>
      )}

      {r.tags && r.tags.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Tag className="h-4 w-4 text-muted-foreground" />
          {r.tags.map((t) => (
            <Badge key={t} variant="outline">
              {t}
            </Badge>
          ))}
        </div>
      )}

      {/* Log CTA */}
      <Card className="mt-8 border-primary/30 bg-primary/[0.04]">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold">Finished studying?</h3>
            <p className="text-sm text-muted-foreground">
              Log this toward your weekly training and sign off.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href={`/log/new?resource=${r.id}`}>
              <PenLine className="h-4 w-4" /> Log this training
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
