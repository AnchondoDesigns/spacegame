"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

async function assertManager() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "manager") throw new Error("Not authorized");
  return { supabase, userId: user.id };
}

const resourceSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(3, "Title is required."),
  category_id: z.string().uuid().optional().or(z.literal("")),
  type: z.enum(["article", "video", "link", "document"]),
  url: z.string().trim().url("Enter a valid URL.").optional().or(z.literal("")),
  summary: z.string().trim().max(500).optional().or(z.literal("")),
  body_markdown: z.string().optional().or(z.literal("")),
  estimated_minutes: z.coerce.number().int().min(1).max(600),
  tags: z.string().optional().or(z.literal("")),
  is_published: z.union([z.literal("on"), z.boolean()]).optional(),
});

export type ResourceActionState = { error?: string; ok?: boolean } | null;

export async function saveResource(
  _prev: ResourceActionState,
  formData: FormData,
): Promise<ResourceActionState> {
  const { supabase, userId } = await assertManager();

  const parsed = resourceSchema.safeParse({
    id: formData.get("id") ?? "",
    title: formData.get("title") ?? "",
    category_id: formData.get("category_id") ?? "",
    type: formData.get("type") ?? "article",
    url: formData.get("url") ?? "",
    summary: formData.get("summary") ?? "",
    body_markdown: formData.get("body_markdown") ?? "",
    estimated_minutes: formData.get("estimated_minutes") ?? 15,
    tags: formData.get("tags") ?? "",
    is_published: formData.get("is_published") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const d = parsed.data;

  const row = {
    title: d.title,
    category_id: d.category_id && d.category_id !== "" ? d.category_id : null,
    type: d.type,
    url: d.url && d.url !== "" ? d.url : null,
    summary: d.summary && d.summary !== "" ? d.summary : null,
    body_markdown: d.body_markdown && d.body_markdown !== "" ? d.body_markdown : null,
    estimated_minutes: d.estimated_minutes,
    tags: d.tags
      ? d.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [],
    is_published: d.is_published === "on" || d.is_published === true,
  };

  if (d.id && d.id !== "") {
    const { error } = await supabase.from("resources").update(row).eq("id", d.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("resources")
      .insert({ ...row, created_by: userId });
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/resources");
  revalidatePath("/resources");
  return { ok: true };
}

export async function deleteResource(formData: FormData) {
  const { supabase } = await assertManager();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase.from("resources").delete().eq("id", id);
    revalidatePath("/admin/resources");
    revalidatePath("/resources");
  }
}

export async function acknowledgeLog(formData: FormData) {
  const { supabase, userId } = await assertManager();
  const logId = String(formData.get("log_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!logId) return;

  await supabase.from("log_reviews").upsert(
    {
      log_id: logId,
      reviewer_id: userId,
      note: note || null,
    },
    { onConflict: "log_id,reviewer_id" },
  );

  revalidatePath("/admin");
  revalidatePath("/admin/reports");
}
