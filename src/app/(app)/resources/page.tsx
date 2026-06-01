import Link from "next/link";
import { Clock, ExternalLink, FileText, Video, LinkIcon, BookText } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/category-icon";
import { cn } from "@/lib/utils";
import type { ResourceType } from "@/lib/database.types";

export const metadata = { title: "Resource Library" };

const typeIcon: Record<ResourceType, typeof FileText> = {
  article: BookText,
  video: Video,
  link: LinkIcon,
  document: FileText,
};

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  await requireProfile();
  const supabase = await createClient();

  const [{ data: categories }, { data: resources }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order"),
    supabase
      .from("resources")
      .select("*, categories(name, slug, icon, color)")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
  ]);

  const cats = categories ?? [];
  const all = resources ?? [];
  const filtered = category
    ? all.filter(
        (r) => (r.categories as { slug?: string } | null)?.slug === category,
      )
    : all;

  return (
    <div>
      <PageHeader
        title="Resource Library"
        description="SOPs, Dutchie how-tos, audit & compliance, cultivation, and safety — pick a topic and log what you learn."
      />

      {/* Category filter chips */}
      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/resources"
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
            !category
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card hover:bg-secondary/60",
          )}
        >
          All
        </Link>
        {cats.map((c) => (
          <Link
            key={c.id}
            href={`/resources?category=${c.slug}`}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              category === c.slug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-secondary/60",
            )}
          >
            <CategoryIcon name={c.icon} className="h-3.5 w-3.5" />
            {c.name}
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            No resources in this category yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const cat = r.categories as
              | { name?: string; icon?: string; color?: string }
              | null;
            const TypeIcon = typeIcon[r.type];
            return (
              <Link key={r.id} href={`/resources/${r.id}`} className="group">
                <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
                  <CardContent className="flex h-full flex-col p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-white"
                        style={{ backgroundColor: cat?.color ?? "var(--primary)" }}
                      >
                        <CategoryIcon name={cat?.icon} className="h-3.5 w-3.5" />
                        {cat?.name}
                      </span>
                      <TypeIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <h3 className="font-display text-base font-semibold leading-snug">
                      {r.title}
                    </h3>
                    {r.summary && (
                      <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted-foreground">
                        {r.summary}
                      </p>
                    )}
                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />~{r.estimated_minutes} min
                      </span>
                      {r.url && (
                        <span className="inline-flex items-center gap-1 text-primary">
                          <ExternalLink className="h-3.5 w-3.5" /> Link
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
