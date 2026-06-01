import { requireManager } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { ResourceManager } from "./resource-manager";

export const metadata = { title: "Manage Resources" };

export default async function ManageResourcesPage() {
  await requireManager();
  const supabase = await createClient();

  const [{ data: resources }, { data: categories }] = await Promise.all([
    supabase
      .from("resources")
      .select("*, categories(name, color, icon)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("id, name, slug").order("sort_order"),
  ]);

  return (
    <div>
      <PageHeader
        title="Manage Resources"
        description="Add SOPs, videos, links, and documents to the training library."
      />
      <ResourceManager
        resources={resources ?? []}
        categories={categories ?? []}
      />
    </div>
  );
}
