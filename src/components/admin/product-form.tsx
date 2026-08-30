"use client";

import * as React from "react";
import { useActionState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { saveProductAction, deleteProductAction } from "@/app/actions/admin";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { slugify } from "@/lib/utils";
import type { ProductStatus } from "@/generated/prisma";

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  details: string;
  price: number;
  salePrice: number | null;
  categoryId: string;
  subcategoryId: string;
  status: ProductStatus;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  tags: string[];
  images: { url: string; alt: string }[];
  variants: {
    id?: string;
    size: string;
    color: string;
    colorHex: string;
    stock: number;
    priceDiff: number;
  }[];
};

export type CategoryOption = { id: string; name: string; parentId: string | null };

const EMPTY: ProductFormValues = {
  name: "", slug: "", sku: "", description: "", details: "",
  price: 0, salePrice: null, categoryId: "", subcategoryId: "",
  status: "DRAFT", isFeatured: false, isNewArrival: false, isBestSeller: false,
  tags: [], images: [], variants: [],
};

export function ProductForm({
  product,
  categories,
  saved = false,
}: {
  product?: ProductFormValues;
  categories: CategoryOption[];
  saved?: boolean;
}) {
  const initial = product ?? EMPTY;
  const [state, action, pending] = useActionState(saveProductAction, emptyFormState);
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = React.useState(initial.name);
  const [slug, setSlug] = React.useState(initial.slug);
  const [slugTouched, setSlugTouched] = React.useState(!!initial.slug);
  const [categoryId, setCategoryId] = React.useState(initial.categoryId);
  const [subcategoryId, setSubcategoryId] = React.useState(initial.subcategoryId);
  // Status and the flags are held in React state rather than left uncontrolled:
  // React resets a form once its action resolves, which would otherwise wipe
  // these choices whenever validation failed.
  const [status, setStatus] = React.useState<ProductStatus>(initial.status);
  const [flags, setFlags] = React.useState({
    isFeatured: initial.isFeatured,
    isNewArrival: initial.isNewArrival,
    isBestSeller: initial.isBestSeller,
  });
  const [images, setImages] = React.useState(initial.images);
  const [variants, setVariants] = React.useState(initial.variants);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, startDelete] = React.useTransition();

  const topLevel = categories.filter((category) => !category.parentId);
  const subcategories = categories.filter((category) => category.parentId === categoryId);

  // A subcategory from the previous category would no longer be valid.
  React.useEffect(() => {
    if (subcategoryId && !categories.some((c) => c.id === subcategoryId && c.parentId === categoryId)) {
      setSubcategoryId("");
    }
  }, [categoryId, subcategoryId, categories]);

  // The slug follows the name until it is edited by hand.
  React.useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  const addImage = () => setImages((current) => [...current, { url: "", alt: "" }]);
  const updateImage = (index: number, patch: Partial<{ url: string; alt: string }>) =>
    setImages((current) => current.map((image, i) => (i === index ? { ...image, ...patch } : image)));
  const removeImage = (index: number) =>
    setImages((current) => current.filter((_, i) => i !== index));
  const moveImage = (index: number, direction: -1 | 1) =>
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const addVariant = () =>
    setVariants((current) => [
      ...current,
      { size: "", color: "", colorHex: "#D8CEC2", stock: 0, priceDiff: 0 },
    ]);
  const updateVariant = (index: number, patch: Partial<ProductFormValues["variants"][number]>) =>
    setVariants((current) => current.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  const removeVariant = (index: number) =>
    setVariants((current) => current.filter((_, i) => i !== index));

  const handleDelete = () => {
    if (!initial.id) return;
    startDelete(async () => {
      const result = await deleteProductAction(initial.id!);
      setConfirmDelete(false);
      toast({ title: result.message, tone: result.ok ? "success" : "error" });
      if (result.ok) router.push("/admin/products");
    });
  };

  const totalStock = variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);

  return (
    <>
      <form action={action} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {initial.id && <input type="hidden" name="productId" value={initial.id} />}
        <input type="hidden" name="images" value={JSON.stringify(images.filter((i) => i.url.trim()))} />
        <input
          type="hidden"
          name="variants"
          value={JSON.stringify(
            variants.map((variant) => ({
              ...variant,
              stock: Number(variant.stock) || 0,
              priceDiff: Number(variant.priceDiff) || 0,
            })),
          )}
        />

        <div className="space-y-5">
          {saved && <Alert tone="success">Product saved.</Alert>}
          {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

          <Card>
            <CardHeader>
              <CardTitle>Basics</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Field id="name" label="Product name" required error={state.errors?.name}>
                <Input
                  id="name"
                  name="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  invalid={!!state.errors?.name}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="slug"
                  label="URL slug"
                  hint={`/products/${slug || "your-product"}`}
                  error={state.errors?.slug}
                >
                  <Input
                    id="slug"
                    name="slug"
                    value={slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlug(event.target.value);
                    }}
                    invalid={!!state.errors?.slug}
                  />
                </Field>

                <Field id="sku" label="SKU" required error={state.errors?.sku}>
                  <Input
                    id="sku"
                    name="sku"
                    defaultValue={state.values?.sku ?? initial.sku}
                    placeholder="AMS-W-XXX-001"
                    required
                    invalid={!!state.errors?.sku}
                  />
                </Field>
              </div>

              <Field id="description" label="Description" required error={state.errors?.description}>
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={state.values?.description ?? initial.description}
                  required
                  invalid={!!state.errors?.description}
                />
              </Field>

              <Field
                id="details"
                label="Details & care"
                hint="One item per line, separated by | — shown as a bullet list."
              >
                <Textarea
                  id="details"
                  name="details"
                  defaultValue={state.values?.details ?? initial.details}
                  placeholder="Fabric: cotton lawn|Machine wash cold|Unstitched"
                />
              </Field>

              <Field id="tags" label="Tags" hint="Comma separated. Used by search and filters.">
                <Input
                  id="tags"
                  name="tags"
                  defaultValue={state.values?.tags ?? initial.tags.join(", ")}
                  placeholder="lawn, summer, printed"
                />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Images</CardTitle>
            </CardHeader>
            <CardBody>
              <Alert tone="info" className="mb-4">
                Images are referenced by path. Put files in <code>public/products/</code> and enter
                the path here, e.g. <code>/products/my-product-1.jpg</code>. Direct upload needs an
                image host — see docs/SETUP.md.
              </Alert>

              {images.length === 0 && (
                <p className="mb-3 text-[13px] text-charcoal">No images yet.</p>
              )}

              <ul className="space-y-3">
                {images.map((image, index) => (
                  <li key={index} className="flex gap-3 border border-taupe p-3">
                    <span className="relative h-20 w-15 shrink-0 overflow-hidden bg-ivory-deep">
                      {image.url.trim() && (
                        <Image src={image.url} alt="" fill sizes="60px" className="object-cover" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <Input
                        value={image.url}
                        onChange={(event) => updateImage(index, { url: event.target.value })}
                        placeholder="/products/example-1.svg"
                        aria-label={`Image ${index + 1} path`}
                        className="h-9"
                      />
                      <Input
                        value={image.alt}
                        onChange={(event) => updateImage(index, { alt: event.target.value })}
                        placeholder="Describe the garment for screen readers"
                        aria-label={`Image ${index + 1} alt text`}
                        className="h-9"
                      />
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move image ${index + 1} up`}
                        className="p-1 text-charcoal-light hover:text-espresso disabled:opacity-30"
                      >
                        <GripVertical aria-hidden className="h-3.5 w-3.5 rotate-90" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove image ${index + 1}`}
                        className="p-1 text-charcoal-light hover:text-danger"
                      >
                        <Trash2 aria-hidden className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <Button type="button" variant="outline" size="sm" onClick={addImage} className="mt-3">
                <Plus aria-hidden className="h-3.5 w-3.5" />
                Add image
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sizes, colours & stock</CardTitle>
            </CardHeader>
            <CardBody>
              {state.errors?.variants && <Alert tone="danger" className="mb-4">{state.errors.variants}</Alert>}

              {variants.length === 0 ? (
                <p className="mb-3 text-[13px] text-charcoal">
                  Add at least one size and colour combination before this product can be sold.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-[13px]">
                    <thead>
                      <tr className="border-b border-taupe text-left text-[11px] uppercase tracking-[0.1em] text-charcoal">
                        <th scope="col" className="pb-2 pr-3 font-medium">Size</th>
                        <th scope="col" className="pb-2 pr-3 font-medium">Colour</th>
                        <th scope="col" className="pb-2 pr-3 font-medium">Swatch</th>
                        <th scope="col" className="pb-2 pr-3 font-medium">Stock</th>
                        <th scope="col" className="pb-2 pr-3 font-medium">± Price</th>
                        <th scope="col" className="pb-2"><span className="sr-only">Remove</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.map((variant, index) => (
                        <tr key={index} className="border-b border-taupe last:border-b-0">
                          <td className="py-2 pr-3">
                            <Input
                              value={variant.size}
                              onChange={(event) => updateVariant(index, { size: event.target.value })}
                              placeholder="M"
                              aria-label={`Size for variant ${index + 1}`}
                              className="h-9 w-24"
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <Input
                              value={variant.color}
                              onChange={(event) => updateVariant(index, { color: event.target.value })}
                              placeholder="Ivory"
                              aria-label={`Colour for variant ${index + 1}`}
                              className="h-9 w-32"
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <input
                              type="color"
                              value={variant.colorHex}
                              onChange={(event) => updateVariant(index, { colorHex: event.target.value })}
                              aria-label={`Colour swatch for variant ${index + 1}`}
                              className="h-9 w-12 cursor-pointer border border-taupe bg-white"
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <Input
                              type="number"
                              min={0}
                              value={variant.stock}
                              onChange={(event) =>
                                updateVariant(index, { stock: Number(event.target.value) })
                              }
                              aria-label={`Stock for variant ${index + 1}`}
                              className="h-9 w-24"
                            />
                          </td>
                          <td className="py-2 pr-3">
                            <Input
                              type="number"
                              value={variant.priceDiff}
                              onChange={(event) =>
                                updateVariant(index, { priceDiff: Number(event.target.value) })
                              }
                              aria-label={`Price adjustment for variant ${index + 1}`}
                              className="h-9 w-24"
                            />
                          </td>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              aria-label={`Remove variant ${index + 1}`}
                              className="p-1.5 text-charcoal-light hover:text-danger"
                            >
                              <Trash2 aria-hidden className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                  <Plus aria-hidden className="h-3.5 w-3.5" />
                  Add variant
                </Button>
                <p className="text-[12px] text-charcoal">Total stock: {totalStock}</p>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Publishing</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Field id="status" label="Status" required>
                <Select
                  id="status"
                  name="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ProductStatus)}
                >
                  <option value="DRAFT">Draft — hidden from the store</option>
                  <option value="ACTIVE">Active — visible and buyable</option>
                  <option value="ARCHIVED">Archived — hidden, kept for history</option>
                </Select>
              </Field>

              <div className="space-y-2.5">
                <Checkbox
                  id="isFeatured"
                  name="isFeatured"
                  checked={flags.isFeatured}
                  onChange={(event) => setFlags((f) => ({ ...f, isFeatured: event.target.checked }))}
                  label="Featured on the homepage"
                />
                <Checkbox
                  id="isNewArrival"
                  name="isNewArrival"
                  checked={flags.isNewArrival}
                  onChange={(event) => setFlags((f) => ({ ...f, isNewArrival: event.target.checked }))}
                  label="New arrival"
                />
                <Checkbox
                  id="isBestSeller"
                  name="isBestSeller"
                  checked={flags.isBestSeller}
                  onChange={(event) => setFlags((f) => ({ ...f, isBestSeller: event.target.checked }))}
                  label="Best seller"
                />
              </div>

              <Button type="submit" fullWidth loading={pending}>
                {initial.id ? "Save changes" : "Create product"}
              </Button>

              {initial.id && (
                <Button
                  type="button"
                  variant="ghost"
                  fullWidth
                  onClick={() => setConfirmDelete(true)}
                  className="text-danger hover:bg-danger-soft"
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                  Delete product
                </Button>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Field id="price" label="Price (PKR)" required error={state.errors?.price}>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min={1}
                  defaultValue={state.values?.price ?? (initial.price || "")}
                  required
                  invalid={!!state.errors?.price}
                />
              </Field>

              <Field
                id="salePrice"
                label="Sale price (PKR)"
                hint="Leave blank when the product is not on sale."
                error={state.errors?.salePrice}
              >
                <Input
                  id="salePrice"
                  name="salePrice"
                  type="number"
                  min={0}
                  defaultValue={state.values?.salePrice ?? (initial.salePrice ?? "")}
                  invalid={!!state.errors?.salePrice}
                />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organisation</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Field id="categoryId" label="Category" required error={state.errors?.categoryId}>
                <Select
                  id="categoryId"
                  name="categoryId"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  required
                  invalid={!!state.errors?.categoryId}
                >
                  <option value="">Select…</option>
                  {topLevel.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="subcategoryId" label="Subcategory">
                <Select
                  id="subcategoryId"
                  name="subcategoryId"
                  value={subcategoryId}
                  onChange={(event) => setSubcategoryId(event.target.value)}
                  disabled={subcategories.length === 0}
                >
                  <option value="">None</option>
                  {subcategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </CardBody>
          </Card>
        </div>
      </form>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete product"
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Delete “{initial.name}”? If it appears on any past order it will be archived instead, so
            order history stays intact.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
