import { Leaf } from "lucide-react";
import { Brand } from "@/components/brand";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-accent p-12 text-accent-foreground lg:flex">
        <div className="bg-grain absolute inset-0 opacity-60" />
        <div className="relative">
          <Brand href="/login" />
        </div>
        <div className="relative max-w-md">
          <Leaf className="mb-6 h-10 w-10 text-gold" />
          <h2 className="font-display text-3xl font-semibold leading-tight">
            Grow your craft. Stay compliant.
          </h2>
          <p className="mt-4 text-accent-foreground/80">
            One hour a week keeps the whole team sharp — SOPs, Dutchie, audit
            readiness, and cultivation best practices, all in one place. Learn
            on your schedule, sign off, and build an auditable record.
          </p>
        </div>
        <p className="relative text-sm text-accent-foreground/60">
          Rare &amp; Exotic Farms · Cultivation Training &amp; Compliance
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand href="/login" />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
