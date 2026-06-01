"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Plus, Pencil, Trash2, Loader2, X, EyeOff } from "lucide-react";
import { saveResource, deleteResource, type ResourceActionState } from "../actions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Resource, ResourceType } from "@/lib/database.types";

type ResourceWithCat = Resource & {
  categories: { name?: string | null; color?: string | null; icon?: string | null } | null;
};
type Cat = { id: string; name: string; slug: string };

function SaveButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {editing ? "Save changes" : "Add resource"}
    </Button>
  );
}

function ResourceForm({
  categories,
  editing,
  onDone,
}: {
  categories: Cat[];
  editing: ResourceWithCat | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState<ResourceActionState, FormData>(
    saveResource,
    null,
  );

  useEffect(() => {
    if (state?.ok) {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  return (
    <Card className="mb-6 border-primary/30">
      <CardContent className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">
            {editing ? "Edit resource" : "New resource"}
          </h3>
          <button onClick={onDone} className="rounded-md p-1.5 hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form action={formAction} className="space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue={editing?.title ?? ""} required />
            </div>
            <div>
              <Label htmlFor="category_id">Category</Label>
              <Select
                id="category_id"
                name="category_id"
                defaultValue={editing?.category_id ?? ""}
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="type">Type</Label>
              <Select
                id="type"
                name="type"
                defaultValue={(editing?.type as ResourceType) ?? "article"}
              >
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="link">Link</option>
                <option value="document">Document</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="estimated_minutes">Estimated minutes</Label>
              <Input
                id="estimated_minutes"
                name="estimated_minutes"
                type="number"
                min={1}
                max={600}
                defaultValue={editing?.estimated_minutes ?? 15}
              />
            </div>
            <div>
              <Label htmlFor="url">URL (optional)</Label>
              <Input
                id="url"
                name="url"
                type="url"
                defaultValue={editing?.url ?? ""}
                placeholder="https://…"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="summary">Summary</Label>
            <Input id="summary" name="summary" defaultValue={editing?.summary ?? ""} />
          </div>

          <div>
            <Label htmlFor="body_markdown">Body (Markdown — for articles)</Label>
            <Textarea
              id="body_markdown"
              name="body_markdown"
              rows={8}
              defaultValue={editing?.body_markdown ?? ""}
              placeholder="## Heading&#10;Write the training content here…"
            />
          </div>

          <div>
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input
              id="tags"
              name="tags"
              defaultValue={editing?.tags?.join(", ") ?? ""}
              placeholder="ipm, pest, scouting"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_published"
              defaultChecked={editing ? editing.is_published : true}
              className="h-4 w-4 rounded border-input accent-[var(--primary)]"
            />
            Published (visible to staff)
          </label>

          {state?.error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          )}

          <div className="flex gap-2">
            <SaveButton editing={!!editing} />
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ResourceManager({
  resources,
  categories,
}: {
  resources: ResourceWithCat[];
  categories: Cat[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ResourceWithCat | null>(null);

  function openNew() {
    setEditing(null);
    setShowForm(true);
  }
  function openEdit(r: ResourceWithCat) {
    setEditing(r);
    setShowForm(true);
  }
  function close() {
    setShowForm(false);
    setEditing(null);
  }

  return (
    <div>
      <div className="mb-6 flex justify-end">
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add resource
        </Button>
      </div>

      {showForm && (
        <ResourceForm
          key={editing?.id ?? "new"}
          categories={categories}
          editing={editing}
          onDone={close}
        />
      )}

      <div className="space-y-2">
        {resources.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No resources yet. Add your first one above.
            </CardContent>
          </Card>
        )}
        {resources.map((r) => (
          <Card key={r.id}>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium">{r.title}</p>
                  {!r.is_published && (
                    <Badge variant="warning">
                      <EyeOff className="h-3 w-3" /> Draft
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {r.categories?.name ?? "Uncategorized"} · {r.type} · ~
                  {r.estimated_minutes} min
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => openEdit(r)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <form
                  action={deleteResource}
                  onSubmit={(e) => {
                    if (!confirm(`Delete "${r.title}"? This cannot be undone.`)) {
                      e.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="id" value={r.id} />
                  <Button
                    size="sm"
                    variant="ghost"
                    type="submit"
                    className="text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
