"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type AccordionItem = {
  id: string;
  title: string;
  content: React.ReactNode;
  defaultOpen?: boolean;
};

/** Details / delivery / returns panels on the product page. */
export function ProductAccordion({ items }: { items: AccordionItem[] }) {
  const [open, setOpen] = React.useState<string[]>(
    items.filter((item) => item.defaultOpen).map((item) => item.id),
  );

  const toggle = (id: string) =>
    setOpen((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
    );

  return (
    <div className="divide-y divide-taupe border-y border-taupe">
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        return (
          <div key={item.id} id={item.id} className="scroll-mt-24">
            <h3>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-expanded={isOpen}
                aria-controls={`panel-${item.id}`}
                className="flex w-full items-center justify-between gap-4 py-4 text-left"
              >
                <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-espresso">
                  {item.title}
                </span>
                {isOpen ? (
                  <Minus aria-hidden className="h-4 w-4 shrink-0 text-charcoal" />
                ) : (
                  <Plus aria-hidden className="h-4 w-4 shrink-0 text-charcoal" />
                )}
              </button>
            </h3>
            <div
              id={`panel-${item.id}`}
              hidden={!isOpen}
              className={cn("pb-5 text-[13.5px] leading-relaxed text-charcoal", isOpen && "animate-fade-in")}
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
