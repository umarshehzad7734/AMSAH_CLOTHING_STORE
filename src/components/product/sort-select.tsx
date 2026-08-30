"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/input";
import { SORT_OPTIONS } from "@/server/products.shared";

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = React.useTransition();

  const current = searchParams.get("sort") ?? "newest";

  const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    if (event.target.value === "newest") params.delete("sort");
    else params.set("sort", event.target.value);
    params.delete("page");
    startTransition(() => {
      router.push(`${pathname}${params.toString() ? `?${params}` : ""}`, { scroll: false });
    });
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="shrink-0 text-[12px] uppercase tracking-[0.1em] text-charcoal">
        Sort
      </label>
      <Select
        id="sort"
        value={current}
        onChange={onChange}
        disabled={pending}
        className="h-9 w-auto min-w-44 py-0 text-[13px]"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
