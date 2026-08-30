import Link from "next/link";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[26px]">{title}</h1>
        {description && <p className="mt-1.5 text-[13.5px] text-charcoal">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  tone?: "default" | "warning" | "danger" | "success";
}) {
  const tones = {
    default: "border-taupe",
    warning: "border-warning/40 bg-warning-soft",
    danger: "border-danger/40 bg-danger-soft",
    success: "border-success/40 bg-success-soft",
  } as const;

  const content = (
    <>
      <p className="text-[11px] uppercase tracking-[0.12em] text-charcoal">{label}</p>
      <p className="mt-2 font-display text-[28px] leading-none text-espresso">{value}</p>
      {hint && <p className="mt-1.5 text-[12px] text-charcoal-light">{hint}</p>}
    </>
  );

  const className = cn(
    "block border bg-white p-4 transition-colors",
    tones[tone],
    href && "hover:border-espresso",
  );

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/** Horizontally scrollable table wrapper — tables never break the layout. */
export function AdminTable({
  head,
  children,
  empty,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto border border-taupe bg-white">
      <table className="w-full min-w-[720px] border-collapse text-[13px]">
        <thead className="border-b border-taupe bg-ivory">
          <tr className="text-left text-[11px] uppercase tracking-[0.1em] text-charcoal">{head}</tr>
        </thead>
        <tbody className="divide-y divide-taupe">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th scope="col" className={cn("px-4 py-3 font-medium", className)} {...props} />;
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-4 py-3 align-middle text-charcoal", className)} {...props} />;
}
