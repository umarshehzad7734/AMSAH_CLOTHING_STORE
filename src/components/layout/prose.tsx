import { cn } from "@/lib/utils";

/** Consistent long-form typography for policy and editorial pages. */
export function Prose({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "max-w-3xl text-[14.5px] leading-relaxed text-charcoal",
        "[&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-[22px] [&_h2]:first:mt-0",
        "[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:text-[17px]",
        "[&_p]:mb-4",
        "[&_ul]:mb-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5",
        "[&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5",
        "[&_a]:text-espresso [&_a]:underline [&_a]:underline-offset-2",
        "[&_strong]:font-medium [&_strong]:text-espresso",
        "[&_table]:mb-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13.5px]",
        "[&_th]:border [&_th]:border-taupe [&_th]:bg-ivory [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium [&_th]:text-espresso",
        "[&_td]:border [&_td]:border-taupe [&_td]:px-3 [&_td]:py-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Marks content that is a placeholder awaiting the shop's real policy text. */
export function PolicyNotice() {
  return (
    <div className="mb-8 border-l-2 border-gold bg-gold-soft/40 px-4 py-3 text-[13px] text-charcoal">
      <p>
        <strong className="font-medium text-espresso">Placeholder text.</strong> This page holds
        sensible default wording so the site is complete. Replace it with AMSAH&apos;s actual policy
        before taking real orders — the file for this page is under{" "}
        <code>src/app/(shop)/</code>.
      </p>
    </div>
  );
}
