import { Leaf, Terminal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/** Shown when Supabase env vars aren't configured yet, instead of crashing. */
export function SetupNotice() {
  return (
    <div className="bg-grain flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-xl">
        <CardContent className="space-y-4 p-8">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold">Finish your setup</h1>
          <p className="text-muted-foreground">
            The platform isn&apos;t connected to Supabase yet. Add your project
            credentials to <code className="text-foreground">.env.local</code> to
            bring it online.
          </p>
          <div className="rounded-lg bg-accent p-4 font-mono text-sm text-accent-foreground">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide opacity-70">
              <Terminal className="h-3.5 w-3.5" /> .env.local
            </div>
            NEXT_PUBLIC_SUPABASE_URL=...
            <br />
            NEXT_PUBLIC_SUPABASE_ANON_KEY=...
          </div>
          <p className="text-sm text-muted-foreground">
            See <code className="text-foreground">README.md</code> and{" "}
            <code className="text-foreground">supabase/README.md</code> for the
            full step-by-step setup.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
