/**
 * Seeds the training library from content/seed-resources.json into Supabase.
 *
 * Usage:
 *   1. Apply the SQL migrations in supabase/migrations (+ supabase/seed.sql) first.
 *   2. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (service role
 *      bypasses RLS — keep it secret, server-only).
 *   3. Run:  npm run seed
 *      (uses Node's --env-file to read .env.local)
 *
 * Idempotent: categories are upserted by slug; resources are inserted only if
 * a resource with the same title doesn't already exist.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

if (!url || !serviceKey) {
  console.error(
    "\n✖ Missing env. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});

const data = JSON.parse(
  readFileSync(join(__dirname, "..", "content", "seed-resources.json"), "utf8"),
);

async function main() {
  console.log("→ Upserting categories…");
  const categoryRows = data.categories.map((c, i) => ({
    slug: c.slug,
    name: c.name,
    description: c.description ?? null,
    icon: c.icon ?? null,
    color: c.color ?? null,
    sort_order: c.sort_order ?? i,
  }));

  const { error: catErr } = await supabase
    .from("categories")
    .upsert(categoryRows, { onConflict: "slug" });
  if (catErr) throw catErr;

  const { data: cats, error: catFetchErr } = await supabase
    .from("categories")
    .select("id, slug");
  if (catFetchErr) throw catFetchErr;
  const slugToId = new Map(cats.map((c) => [c.slug, c.id]));
  console.log(`  ✓ ${cats.length} categories ready`);

  const { data: existing, error: exErr } = await supabase
    .from("resources")
    .select("title");
  if (exErr) throw exErr;
  const existingTitles = new Set((existing ?? []).map((r) => r.title));

  const toInsert = data.resources
    .filter((r) => !existingTitles.has(r.title))
    .map((r) => ({
      title: r.title,
      category_id: slugToId.get(r.category_slug) ?? null,
      type: r.type ?? "article",
      url: r.url ?? null,
      summary: r.summary ?? null,
      body_markdown: r.body_markdown ?? null,
      estimated_minutes: r.estimated_minutes ?? 15,
      tags: r.tags ?? [],
      is_published: true,
    }));

  if (toInsert.length === 0) {
    console.log("→ Resources already seeded (nothing new to insert).");
  } else {
    console.log(`→ Inserting ${toInsert.length} resources…`);
    const { error: resErr } = await supabase.from("resources").insert(toInsert);
    if (resErr) throw resErr;
    console.log(`  ✓ Inserted ${toInsert.length} resources`);
  }

  console.log("\n✓ Seed complete.\n");
}

main().catch((err) => {
  console.error("\n✖ Seed failed:", err.message ?? err);
  process.exit(1);
});
