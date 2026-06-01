import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/database.types";

/** Returns the signed-in user's profile, or null if not authenticated. */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return profile ?? null;
}

/** Like getProfile but redirects to /login when there's no session. */
export async function requireProfile(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  return profile;
}

/** Requires a manager; staff are bounced to the dashboard. */
export async function requireManager(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "manager") redirect("/dashboard");
  return profile;
}

export function isManager(profile: Profile | null): boolean {
  return profile?.role === "manager";
}
