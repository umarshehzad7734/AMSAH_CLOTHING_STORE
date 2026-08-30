"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCategoryAction, saveCategoryAction } from "@/app/actions/admin";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { useToast } from "@/components/ui/toast";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  position: number;
  isActive: boolean;
  parent: { name: string } | null;
  _count: { products: number; subProducts: number };
};

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [editing, setEditing] = React.useState<CategoryRow | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState<CategoryRow | null>(null);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const close = () => {
    setEditing(null);
    setCreating(false);
    router.refresh();
  };

  const remove = (category: CategoryRow) => {
    startTransition(async () => {
      const result = await deleteCategoryAction(category.id);
      toast({ title: result.message, tone: result.ok ? "success" : "error" });
      if (result.ok) setConfirmDelete(null);
      router.refresh();
    });
  };

  const parents = categories.filter((category) => !category.parentId);

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden className="h-3.5 w-3.5" />
          Add category
        </Button>
      </div>

      <AdminTable
        head={
          <>
            <Th>Name</Th>
            <Th>Slug</Th>
            <Th>Parent</Th>
            <Th>Products</Th>
            <Th>Order</Th>
            <Th>Status</Th>
            <Th><span className="sr-only">Actions</span></Th>
          </>
        }
        empty={
          categories.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-charcoal">No categories yet.</p>
          ) : undefined
        }
      >
        {categories.map((category) => (
          <tr key={category.id} className="hover:bg-ivory">
            <Td className="font-medium text-espresso">
              {category.parentId && <span className="text-charcoal-light">— </span>}
              {category.name}
            </Td>
            <Td className="font-mono text-[12px]">{category.slug}</Td>
            <Td>{category.parent?.name ?? "—"}</Td>
            <Td>{category._count.products + category._count.subProducts}</Td>
            <Td>{category.position}</Td>
            <Td>
              <Badge tone={category.isActive ? "success" : "neutral"}>
                {category.isActive ? "Active" : "Hidden"}
              </Badge>
            </Td>
            <Td>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(category)}
                  aria-label={`Edit ${category.name}`}
                  className="p-1.5 text-charcoal-light hover:text-espresso"
                >
                  <Pencil aria-hidden className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(category)}
                  aria-label={`Delete ${category.name}`}
                  className="p-1.5 text-charcoal-light hover:text-danger"
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                </button>
              </div>
            </Td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={creating} onClose={close} title="Add category" side="center" className="max-w-lg">
        <div className="p-5 sm:p-6">
          <CategoryForm parents={parents} onSaved={close} />
        </div>
      </Modal>

      <Modal open={!!editing} onClose={close} title="Edit category" side="center" className="max-w-lg">
        <div className="p-5 sm:p-6">
          {editing && (
            <CategoryForm
              category={editing}
              parents={parents.filter((parent) => parent.id !== editing.id)}
              onSaved={close}
            />
          )}
        </div>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete category"
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Delete “{confirmDelete?.name}”? Categories that still have products or subcategories
            cannot be deleted.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button variant="danger" loading={pending} onClick={() => confirmDelete && remove(confirmDelete)}>
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function CategoryForm({
  category,
  parents,
  onSaved,
}: {
  category?: CategoryRow;
  parents: CategoryRow[];
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(saveCategoryAction, emptyFormState);
  const savedRef = React.useRef(false);
  // Controlled so the choice survives React resetting the form after a failed
  // submit — an unchecked box is simply absent from the submitted data.
  const [isActive, setIsActive] = React.useState(category ? category.isActive : true);

  React.useEffect(() => {
    if (state.ok && !savedRef.current) {
      savedRef.current = true;
      onSaved();
    }
  }, [state.ok, onSaved]);

  const value = (field: string, fallback?: string | null) =>
    state.values?.[field] ?? fallback ?? "";

  return (
    <form action={action} className="space-y-4" noValidate>
      {category && <input type="hidden" name="categoryId" value={category.id} />}
      {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

      <Field id="cat-name" label="Name" required error={state.errors?.name}>
        <Input
          id="cat-name"
          name="name"
          defaultValue={value("name", category?.name)}
          required
          invalid={!!state.errors?.name}
        />
      </Field>

      <Field
        id="cat-slug"
        label="URL slug"
        hint="Leave blank to generate from the name."
        error={state.errors?.slug}
      >
        <Input
          id="cat-slug"
          name="slug"
          defaultValue={value("slug", category?.slug)}
          invalid={!!state.errors?.slug}
        />
      </Field>

      <Field id="cat-parent" label="Parent category" error={state.errors?.parentId}>
        <Select id="cat-parent" name="parentId" defaultValue={value("parentId", category?.parentId)}>
          <option value="">None — this is a top-level category</option>
          {parents.map((parent) => (
            <option key={parent.id} value={parent.id}>
              {parent.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field id="cat-description" label="Description">
        <Textarea
          id="cat-description"
          name="description"
          defaultValue={value("description", category?.description)}
          className="min-h-20"
        />
      </Field>

      <Field id="cat-image" label="Image path" hint="e.g. /banners/collection-women.svg">
        <Input id="cat-image" name="imageUrl" defaultValue={value("imageUrl", category?.imageUrl)} />
      </Field>

      <Field id="cat-position" label="Display order" hint="Lower numbers appear first.">
        <Input
          id="cat-position"
          name="position"
          type="number"
          min={0}
          defaultValue={state.values?.position ?? category?.position ?? 0}
        />
      </Field>

      <Checkbox
        id="cat-active"
        name="isActive"
        checked={isActive}
        onChange={(event) => setIsActive(event.target.checked)}
        label="Visible in the store"
      />

      <Button type="submit" loading={pending}>
        {category ? "Save changes" : "Create category"}
      </Button>
    </form>
  );
}
