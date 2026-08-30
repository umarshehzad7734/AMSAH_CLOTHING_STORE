"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn, formatPrice } from "@/lib/client-utils";

export type FilterOptions = {
  sizes: string[];
  colors: { name: string; hex: string }[];
  minPrice: number;
  maxPrice: number;
  subcategories: { name: string; slug: string }[];
};

/**
 * Filters are stored in the URL, so every filtered view is shareable,
 * bookmarkable and works with the browser's back button.
 */
export function FilterSidebar({ options }: { options: FilterOptions }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const activeCount = useActiveFilterCount();

  return (
    <>
      {/* Mobile trigger */}
      <div className="lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setMobileOpen(true)} className="w-full">
          <SlidersHorizontal aria-hidden className="h-3.5 w-3.5" />
          Filter{activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
      </div>

      <Modal open={mobileOpen} onClose={() => setMobileOpen(false)} title="Filter" side="left">
        <div className="p-5">
          <FilterControls options={options} onApply={() => setMobileOpen(false)} showApply />
        </div>
      </Modal>

      {/* Desktop sidebar */}
      <aside aria-label="Product filters" className="hidden lg:block">
        <FilterControls options={options} />
      </aside>
    </>
  );
}

function useActiveFilterCount() {
  const searchParams = useSearchParams();
  return ["size", "color", "subcategory", "minPrice", "maxPrice", "inStock", "onSale"].reduce(
    (count, key) => count + searchParams.getAll(key).filter(Boolean).length,
    0,
  );
}

function FilterControls({
  options,
  onApply,
  showApply = false,
}: {
  options: FilterOptions;
  onApply?: () => void;
  showApply?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = React.useTransition();

  const selectedSizes = searchParams.getAll("size");
  const selectedColors = searchParams.getAll("color");
  const selectedSub = searchParams.get("subcategory") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const inStock = searchParams.get("inStock") === "1";
  const onSale = searchParams.get("onSale") === "1";
  const activeCount = useActiveFilterCount();

  const apply = React.useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      params.delete("page"); // any filter change returns to page one
      startTransition(() => {
        router.push(`${pathname}${params.toString() ? `?${params}` : ""}`, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const toggleMulti = (key: string, value: string) =>
    apply((params) => {
      const current = params.getAll(key);
      params.delete(key);
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      next.forEach((v) => params.append(key, v));
    });

  const setSingle = (key: string, value: string | null) =>
    apply((params) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });

  const clearAll = () =>
    apply((params) => {
      ["size", "color", "subcategory", "minPrice", "maxPrice", "inStock", "onSale"].forEach((key) =>
        params.delete(key),
      );
    });

  const priceBands = buildPriceBands(options.minPrice, options.maxPrice);

  return (
    <div className={cn("space-y-7", pending && "opacity-60")}>
      {activeCount > 0 && (
        <div className="flex items-center justify-between border-b border-taupe pb-3">
          <p className="text-[12px] text-charcoal">
            {activeCount} filter{activeCount === 1 ? "" : "s"} applied
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="flex items-center gap-1 text-[12px] text-espresso underline underline-offset-2 hover:text-charcoal"
          >
            <X aria-hidden className="h-3 w-3" />
            Clear all
          </button>
        </div>
      )}

      {options.subcategories.length > 0 && (
        <FilterGroup title="Category">
          <ul className="space-y-1.5">
            <li>
              <FilterRadio
                checked={selectedSub === ""}
                label="All"
                onChange={() => setSingle("subcategory", null)}
              />
            </li>
            {options.subcategories.map((sub) => (
              <li key={sub.slug}>
                <FilterRadio
                  checked={selectedSub === sub.slug}
                  label={sub.name}
                  onChange={() => setSingle("subcategory", sub.slug)}
                />
              </li>
            ))}
          </ul>
        </FilterGroup>
      )}

      {options.sizes.length > 0 && (
        <FilterGroup title="Size">
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((size) => {
              const active = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Filter by size ${size}`}
                  onClick={() => toggleMulti("size", size)}
                  className={cn(
                    "min-w-11 border px-2.5 py-1.5 text-[12px] transition-colors",
                    active
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-taupe text-charcoal hover:border-espresso hover:text-espresso",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {options.colors.length > 0 && (
        <FilterGroup title="Colour">
          <ul className="space-y-2">
            {options.colors.map((color) => {
              const active = selectedColors.includes(color.name);
              return (
                <li key={color.name}>
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-label={`Filter by colour ${color.name}`}
                    onClick={() => toggleMulti("color", color.name)}
                    className="flex w-full items-center gap-2.5 text-left text-[13px] text-charcoal transition-colors hover:text-espresso"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border",
                        active ? "border-espresso ring-1 ring-espresso ring-offset-1" : "border-taupe",
                      )}
                      style={{ backgroundColor: color.hex }}
                    >
                      {active && <Check className="h-2.5 w-2.5 text-white mix-blend-difference" />}
                    </span>
                    <span className={cn(active && "text-espresso")}>{color.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </FilterGroup>
      )}

      {priceBands.length > 0 && (
        <FilterGroup title="Price">
          <ul className="space-y-1.5">
            <li>
              <FilterRadio
                checked={!minPrice && !maxPrice}
                label="Any price"
                onChange={() =>
                  apply((params) => {
                    params.delete("minPrice");
                    params.delete("maxPrice");
                  })
                }
              />
            </li>
            {priceBands.map((band) => {
              const checked =
                minPrice === String(band.min ?? "") && maxPrice === String(band.max ?? "");
              return (
                <li key={band.label}>
                  <FilterRadio
                    checked={checked}
                    label={band.label}
                    onChange={() =>
                      apply((params) => {
                        if (band.min != null) params.set("minPrice", String(band.min));
                        else params.delete("minPrice");
                        if (band.max != null) params.set("maxPrice", String(band.max));
                        else params.delete("maxPrice");
                      })
                    }
                  />
                </li>
              );
            })}
          </ul>
        </FilterGroup>
      )}

      <FilterGroup title="Availability">
        <ul className="space-y-2">
          <li>
            <FilterCheck
              checked={inStock}
              label="In stock only"
              onChange={() => setSingle("inStock", inStock ? null : "1")}
            />
          </li>
          <li>
            <FilterCheck
              checked={onSale}
              label="On sale"
              onChange={() => setSingle("onSale", onSale ? null : "1")}
            />
          </li>
        </ul>
      </FilterGroup>

      {showApply && (
        <Button fullWidth onClick={onApply}>
          Show results
        </Button>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-espresso">
        {title}
      </h3>
      {children}
    </div>
  );
}

function FilterRadio({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onChange}
      className={cn(
        "flex w-full items-center gap-2.5 text-left text-[13px] transition-colors",
        checked ? "text-espresso" : "text-charcoal hover:text-espresso",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
          checked ? "border-espresso" : "border-taupe",
        )}
      >
        {checked && <span className="h-2 w-2 rounded-full bg-espresso" />}
      </span>
      {label}
    </button>
  );
}

function FilterCheck({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onChange}
      className={cn(
        "flex w-full items-center gap-2.5 text-left text-[13px] transition-colors",
        checked ? "text-espresso" : "text-charcoal hover:text-espresso",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center border",
          checked ? "border-espresso bg-espresso" : "border-taupe",
        )}
      >
        {checked && <Check className="h-2.5 w-2.5 text-ivory" />}
      </span>
      {label}
    </button>
  );
}

/** Sensible price bands derived from the actual catalogue range. */
function buildPriceBands(min: number, max: number) {
  if (max <= 0 || max <= min) return [];
  const steps = [2000, 5000, 10000, 20000, 50000].filter((s) => s > min && s < max);
  const bands: { label: string; min: number | null; max: number | null }[] = [];

  let previous: number | null = null;
  for (const step of steps) {
    bands.push({
      label: previous === null ? `Under ${formatPrice(step)}` : `${formatPrice(previous)} – ${formatPrice(step)}`,
      min: previous,
      max: step,
    });
    previous = step;
  }
  if (previous !== null) bands.push({ label: `${formatPrice(previous)} and above`, min: previous, max: null });
  return bands;
}
