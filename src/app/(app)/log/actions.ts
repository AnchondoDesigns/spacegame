"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { trainingWeekKey } from "@/lib/week";

const schema = z
  .object({
    resourceId: z.string().uuid().optional().or(z.literal("")),
    customTitle: z.string().trim().max(200).optional().or(z.literal("")),
    description: z
      .string()
      .trim()
      .min(20, "Please write at least a sentence (20+ characters) about what you learned."),
    minutes: z.coerce.number().int().min(1, "Enter the minutes you spent.").max(600),
    signature: z.string().trim().min(2, "Type your full name to sign."),
    attest: z.union([z.literal("on"), z.literal("true"), z.boolean()]),
  })
  .refine((d) => (d.resourceId && d.resourceId !== "") || (d.customTitle && d.customTitle !== ""), {
    message: "Choose a resource or describe what you studied.",
    path: ["resourceId"],
  });

export type LogActionState = { error?: string } | null;

export async function submitTrainingLog(
  _prev: LogActionState,
  formData: FormData,
): Promise<LogActionState> {
  const parsed = schema.safeParse({
    resourceId: formData.get("resourceId") ?? "",
    customTitle: formData.get("customTitle") ?? "",
    description: formData.get("description") ?? "",
    minutes: formData.get("minutes") ?? "",
    signature: formData.get("signature") ?? "",
    attest: formData.get("attest") ?? false,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const d = parsed.data;
  if (!d.attest) {
    return { error: "Please confirm the attestation before signing." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please sign in again." };

  const { error } = await supabase.from("training_logs").insert({
    user_id: user.id,
    training_week: trainingWeekKey(),
    resource_id: d.resourceId && d.resourceId !== "" ? d.resourceId : null,
    custom_resource_title:
      d.customTitle && d.customTitle !== "" ? d.customTitle : null,
    description: d.description,
    minutes_spent: d.minutes,
    signature_name: d.signature,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/log");
  redirect("/log?logged=1");
}
