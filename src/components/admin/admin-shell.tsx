"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Boxes, LayoutDashboard, LogOut, Mail, MessageSquare, Package, Percent, Settings,
  ShoppingCart, Store, Tags, Users, Menu, X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: Percent },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin/messages", label: "Messages", icon: Mail },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);

  // Close the mobile drawer when the route changes.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-espresso text-ivory transition-transform duration-300 lg:static lg:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-ivory/12 px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image src="/brand/amsah-logo-light.svg" alt="AMSAH" width={320} height={84} className="h-6 w-auto" />
            <span className="text-[10px] uppercase tracking-[0.16em] text-ivory/50">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="p-1 text-ivory/70 lg:hidden"
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin" className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-0.5 px-3">
            {nav.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-[13px] transition-colors",
                      active ? "bg-ivory/12 text-ivory" : "text-ivory/65 hover:bg-ivory/8 hover:text-ivory",
                    )}
                  >
                    <Icon aria-hidden className="h-4 w-4 shrink-0" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-ivory/12 p-3">
          <p className="px-3 pb-2 text-[12px] text-ivory/50">Signed in as {adminName}</p>
          <Link
            href="/"
            className="flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-[13px] text-ivory/65 transition-colors hover:bg-ivory/8 hover:text-ivory"
          >
            <Store aria-hidden className="h-4 w-4" />
            View store
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-[2px] px-3 py-2.5 text-left text-[13px] text-ivory/65 transition-colors hover:bg-ivory/8 hover:text-ivory"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-espresso/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden
        />
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-taupe bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="p-2 text-espresso"
          >
            <Menu aria-hidden className="h-5 w-5" />
          </button>
          <span className="text-[13px] font-medium uppercase tracking-[0.14em] text-espresso">
            AMSAH Admin
          </span>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
