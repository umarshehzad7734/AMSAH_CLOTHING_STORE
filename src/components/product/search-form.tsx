"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** The on-page search form used by /search. */
export function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  const [term, setTerm] = React.useState(defaultValue);
  const router = useRouter();

  // Follow the prop when the page's search term changes.
  const [lastDefault, setLastDefault] = React.useState(defaultValue);
  if (lastDefault !== defaultValue) {
    setLastDefault(defaultValue);
    setTerm(defaultValue);
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = term.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <form onSubmit={submit} role="search" className="relative">
      <label htmlFor="page-search" className="sr-only">
        Search products
      </label>
      <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal" />
      <input
        id="page-search"
        type="search"
        name="q"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Search products…"
        className="w-full rounded-[2px] border border-taupe bg-white py-3 pl-11 pr-24 text-[14px] text-espresso placeholder:text-charcoal-light focus:border-espresso focus:outline-none"
      />
      <button
        type="submit"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-espresso px-4 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-espresso-soft"
      >
        Search
      </button>
    </form>
  );
}
