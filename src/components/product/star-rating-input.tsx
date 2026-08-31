"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/**
 * Accessible star picker built from radio inputs, so it works with a keyboard
 * and announces itself properly to screen readers.
 */
export function StarRatingInput({
  name,
  value,
  onChange,
  invalid,
}: {
  name: string;
  value: number;
  onChange: (rating: number) => void;
  invalid?: boolean;
}) {
  const [hovered, setHovered] = React.useState(0);
  const shown = hovered || value;

  return (
    <div className="flex items-center gap-3">
      <fieldset
        className="flex items-center gap-0.5"
        onMouseLeave={() => setHovered(0)}
        aria-invalid={invalid || undefined}
      >
        <legend className="sr-only">Your rating, from 1 to 5 stars</legend>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            onMouseEnter={() => setHovered(star)}
            className="cursor-pointer p-1"
            title={LABELS[star]}
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="sr-only-focusable absolute"
            />
            <Star
              aria-hidden
              className={cn(
                "h-6 w-6 transition-colors",
                star <= shown ? "fill-gold text-gold" : "text-taupe",
              )}
            />
            <span className="sr-only">
              {star} star{star === 1 ? "" : "s"} — {LABELS[star]}
            </span>
          </label>
        ))}
      </fieldset>

      <span aria-live="polite" className="text-[13px] text-charcoal">
        {shown ? LABELS[shown] : "Select a rating"}
      </span>
    </div>
  );
}
