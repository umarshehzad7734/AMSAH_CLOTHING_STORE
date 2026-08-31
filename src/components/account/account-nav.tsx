"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LayoutDashboard, LogOut, MapPin, Package, Settings, Star, User } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "Overview", icon: User, exact: true },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/reviews", label: "Reviews", icon: Star },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/settings", label: "Settings", icon: Settings },
];

export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="lg:sticky lg:top-24 lg:self-start">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto border-b border-taupe pb-2 lg:flex-col lg:gap-0.5 lg:border-b-0 lg:pb-0">
        {links.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-[13px] transition-colors",
                  active ? "bg-espresso text-ivory" : "text-charcoal hover:bg-taupe/40 hover:text-espresso",
                )}
              >
                <Icon aria-hidden className="h-4 w-4" />
                {label}
              </Link>
            </li>
          );
        })}

        {isAdmin && (
          <li className="shrink-0">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-[13px] text-gold transition-colors hover:bg-taupe/40"
            >
              <LayoutDashboard aria-hidden className="h-4 w-4" />
              Admin dashboard
            </Link>
          </li>
        )}

        <li className="shrink-0 lg:mt-2 lg:border-t lg:border-taupe lg:pt-2">
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-[13px] text-charcoal transition-colors hover:bg-taupe/40 hover:text-espresso"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
