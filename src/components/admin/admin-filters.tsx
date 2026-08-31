"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type SelectFilter = {
  name: string;
  label: string;
  options: { value: string; label: string }[];
};

/** Shared search + dropdown filter bar for the admin list screens. */
export function AdminFilters({
  searchPlaceholder = "Search…",
  selects = [],
}: {
  searchPlaceholder?: string;
  selects?: SelectFilter[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = React.useTransition();
  const urlTerm = searchParams.get("q") ?? "";
  const [term, setTerm] = React.useState(urlTerm);

  // Follow the URL when it changes (back button, cleared filters), without an
  // effect that would render once with the stale value first.
  const [lastUrlTerm, setLastUrlTerm] = React.useState(urlTerm);
  if (lastUrlTerm !== urlTerm) {
    setLastUrlTerm(urlTerm);
    setTerm(urlTerm);
  }

  const push = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    params.delete("page");
    startTransition(() => {
      router.push(`${pathname}${params.toString() ? `?${params}` : ""}`);
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    push((params) => {
      const trimmed = term.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
    });
  };

  const hasFilters =
    !!searchParams.get("q") || selects.some((select) => !!searchParams.get(select.name));

  return (
    <div className="flex flex-wrap items-end gap-3">
      <form onSubmit={submit} role="search" className="min-w-56 flex-1">
        <label htmlFor="admin-search" className="mb-1.5 block text-[11px] uppercase tracking-[0.1em] text-charcoal">
          Search
        </label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal" />
          <Input
            id="admin-search"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 pl-9"
          />
        </div>
      </form>

      {selects.map((select) => (
        <div key={select.name}>
          <label
            htmlFor={`filter-${select.name}`}
            className="mb-1.5 block text-[11px] uppercase tracking-[0.1em] text-charcoal"
          >
            {select.label}
          </label>
          <Select
            id={`filter-${select.name}`}
            value={searchParams.get(select.name) ?? ""}
            disabled={pending}
            onChange={(event) =>
              push((params) => {
                if (event.target.value) params.set(select.name, event.target.value);
                else params.delete(select.name);
              })
            }
            className="h-10 min-w-40 py-0 text-[13px]"
          >
            {select.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      ))}

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-10"
          onClick={() =>
            push((params) => {
              params.delete("q");
              selects.forEach((select) => params.delete(select.name));
            })
          }
        >
          <X aria-hidden className="h-3.5 w-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}
