import { icons, LucideProps, BookOpen } from "lucide-react";

/** Convert a kebab-case lucide name (e.g. "shield-check") to PascalCase ("ShieldCheck"). */
function toPascal(name: string): string {
  return name
    .split(/[-_\s]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

/** Renders a lucide icon by its (kebab-case) name, falling back to BookOpen. */
export function CategoryIcon({
  name,
  ...props
}: { name?: string | null } & Omit<LucideProps, "name">) {
  const key = name ? toPascal(name) : "";
  const Icon = (icons as Record<string, React.ComponentType<LucideProps>>)[key] ?? BookOpen;
  return <Icon {...props} />;
}
