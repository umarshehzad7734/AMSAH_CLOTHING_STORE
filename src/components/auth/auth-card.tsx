import Link from "next/link";

export function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-taupe bg-white p-6 sm:p-8">
      <h1 className="text-[26px]">{title}</h1>
      {description && <p className="mt-2 text-[14px] leading-relaxed text-charcoal">{description}</p>}
      <div className="mt-6">{children}</div>
      {footer && (
        <div className="mt-6 border-t border-taupe pt-5 text-center text-[13px] text-charcoal">
          {footer}
        </div>
      )}
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-6 items-center font-medium text-espresso underline underline-offset-2 hover:text-charcoal">
      {children}
    </Link>
  );
}
