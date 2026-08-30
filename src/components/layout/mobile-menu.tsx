"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Package, User } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { mainNav, footerNav } from "@/config/navigation";
import { cn, isPlaceholder } from "@/lib/client-utils";
import { siteConfig } from "@/config/site";
import type { SessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";

export function MobileMenu({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: SessionUser | null;
}) {
  const [expanded, setExpanded] = React.useState<string | null>(null);

  return (
    <Modal open={open} onClose={onClose} title="Menu" side="left">
      <nav aria-label="Mobile" className="flex h-full flex-col">
        <ul className="border-b border-taupe">
          {mainNav.map((item) => {
            const isOpen = expanded === item.label;
            return (
              <li key={item.label} className="border-b border-taupe last:border-b-0">
                <div className="flex items-center">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex-1 px-5 py-3.5 text-[14px] font-medium uppercase tracking-[0.1em]",
                      item.accent ? "text-rose" : "text-espresso",
                    )}
                  >
                    {item.label}
                  </Link>
                  {item.children && (
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : item.label)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${item.label}`}
                      className="px-5 py-3.5 text-charcoal"
                    >
                      <ChevronDown
                        aria-hidden
                        className={cn("h-4 w-4 transition-transform duration-300", isOpen && "rotate-180")}
                      />
                    </button>
                  )}
                </div>
                {item.children && isOpen && (
                  <ul className="animate-fade-in bg-ivory pb-2">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={onClose}
                          className="block py-2.5 pl-9 pr-5 text-[13px] text-charcoal"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        <ul className="border-b border-taupe py-2">
          {user ? (
            <>
              <li>
                <Link
                  href="/account"
                  onClick={onClose}
                  className="flex items-center gap-3 px-5 py-2.5 text-[13px] text-charcoal"
                >
                  <User aria-hidden className="h-4 w-4" />
                  {user.name}
                </Link>
              </li>
              <li>
                <Link
                  href="/account/orders"
                  onClick={onClose}
                  className="flex items-center gap-3 px-5 py-2.5 text-[13px] text-charcoal"
                >
                  <Package aria-hidden className="h-4 w-4" />
                  My orders
                </Link>
              </li>
              <li>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-3 px-5 py-2.5 text-left text-[13px] text-charcoal"
                  >
                    <LogOut aria-hidden className="h-4 w-4" />
                    Sign out
                  </button>
                </form>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link href="/login" onClick={onClose} className="block px-5 py-2.5 text-[13px] text-charcoal">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/register" onClick={onClose} className="block px-5 py-2.5 text-[13px] text-charcoal">
                  Create an account
                </Link>
              </li>
            </>
          )}
        </ul>

        <ul className="py-2">
          {footerNav.help.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onClose} className="block px-5 py-2 text-[13px] text-charcoal">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {!isPlaceholder(siteConfig.contact.email) && (
          <div className="mt-auto border-t border-taupe px-5 py-4 text-[12px] text-charcoal">
            <a href={`mailto:${siteConfig.contact.email}`} className="underline underline-offset-2">
              {siteConfig.contact.email}
            </a>
          </div>
        )}
      </nav>
    </Modal>
  );
}
