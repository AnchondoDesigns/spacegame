import { requireProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { AppShell } from "@/components/app-shell";
import { SetupNotice } from "@/components/setup-notice";
import { signOut } from "./actions";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const profile = await requireProfile();

  return (
    <AppShell profile={profile} signOutAction={signOut}>
      {children}
    </AppShell>
  );
}
