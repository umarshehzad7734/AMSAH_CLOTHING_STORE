"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Price } from "@/components/ui/price";
import { formatPrice } from "@/lib/utils";

type Suggestion = {
  name: string;
  slug: string;
  price: number;
  salePrice: number | null;
  image: string | null;
  category: string;
};

const POPULAR = ["Lawn suit", "Kurti", "Unstitched", "Kids", "Waistcoat", "Dupatta"];

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = React.useState("");
  const [results, setResults] = React.useState<Suggestion[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [searched, setSearched] = React.useState(false);
  const router = useRouter();

  // Reset the dialog each time it is opened, during render rather than in an
  // effect so the previous search is never briefly visible.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setTerm("");
      setResults([]);
      setSearched(false);
    }
  }

  // Debounced suggestions, with the in-flight request aborted on each keystroke.
  const trimmedTerm = term.trim();
  const isSearchable = trimmedTerm.length >= 2;

  // Clear stale results as soon as the term becomes too short to search.
  const [lastSearchable, setLastSearchable] = React.useState(isSearchable);
  if (lastSearchable !== isSearchable) {
    setLastSearchable(isSearchable);
    if (!isSearchable) {
      setResults([]);
      setSearched(false);
    }
  }

  React.useEffect(() => {
    const trimmed = term.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    // The spinner is switched on inside the timer callback rather than in the
    // effect body, so a keystroke does not force an extra render before the
    // debounce has even elapsed.
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { results: Suggestion[] };
        setResults(data.results);
        setSearched(true);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setResults([]);
          setSearched(true);
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [term]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = term.trim();
    if (!trimmed) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const goToTerm = (value: string) => {
    onClose();
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  return (
    <Modal open={open} onClose={onClose} title="Search products" hideTitle side="center" className="max-w-2xl">
      <div className="p-5 sm:p-6">
        <form onSubmit={submit} role="search">
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal" />
            <input
              id="site-search"
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search by name, SKU, colour or category…"
              autoComplete="off"
              className="w-full rounded-[2px] border border-taupe bg-white py-3.5 pl-11 pr-11 text-[15px] text-espresso placeholder:text-charcoal-light focus:border-espresso focus:outline-none"
            />
            {loading && (
              <Loader2 aria-hidden className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-charcoal" />
            )}
            {!loading && term && (
              <button
                type="button"
                onClick={() => setTerm("")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-charcoal hover:text-espresso"
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        {term.trim().length < 2 && (
          <div className="mt-6">
            <p className="eyebrow mb-3">Popular searches</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToTerm(item)}
                  className="rounded-[2px] border border-taupe px-3 py-1.5 text-[12px] text-charcoal transition-colors hover:border-espresso hover:text-espresso"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && (
          <ul className="mt-5 divide-y divide-taupe border-t border-taupe">
            {results.map((item) => (
              <li key={item.slug}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/products/${item.slug}`);
                  }}
                  className="flex w-full items-center gap-4 py-3 text-left transition-colors hover:bg-ivory"
                >
                  <span className="relative h-16 w-12 shrink-0 overflow-hidden bg-ivory-deep">
                    {item.image && (
                      <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] uppercase tracking-[0.1em] text-charcoal-light">
                      {item.category}
                    </span>
                    <span className="block truncate text-[14px] text-espresso">{item.name}</span>
                    <Price price={item.price} salePrice={item.salePrice} size="sm" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {searched && !loading && results.length === 0 && term.trim().length >= 2 && (
          <div className="mt-8 text-center">
            <p className="text-[15px] text-espresso">
              No products match “{term.trim()}”.
            </p>
            <p className="mt-1.5 text-[13px] text-charcoal">
              Try a different word, or browse the full collection.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push("/shop");
              }}
              className="link-underline mt-4 text-[12px] font-medium uppercase tracking-[0.12em] text-espresso"
            >
              Browse all products
            </button>
          </div>
        )}

        {results.length > 0 && (
          <button
            type="button"
            onClick={() => goToTerm(term.trim())}
            className="mt-5 w-full border-t border-taupe pt-4 text-center text-[12px] font-medium uppercase tracking-[0.12em] text-espresso hover:text-charcoal"
          >
            See all results for “{term.trim()}”
          </button>
        )}

        <p className="sr-only" aria-live="polite">
          {loading
            ? "Searching"
            : searched
              ? `${results.length} suggestion${results.length === 1 ? "" : "s"} found`
              : ""}
        </p>
        <p className="sr-only">Prices shown in {formatPrice(0).split(" ")[0]}</p>
      </div>
    </Modal>
  );
}
