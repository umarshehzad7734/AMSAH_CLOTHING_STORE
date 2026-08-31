"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { SearchDialog } from "@/components/layout/search-dialog";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { useCart } from "@/components/providers/cart-provider";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { mainNav } from "@/config/navigation";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

export function Header({ user }: { user: SessionUser | null }) {
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<string | null>(null);
  const closeTimer = React.useRef<number | undefined>(undefined);

  const pathname = usePathname();
  const { cart, openDrawer } = useCart();
  const { count: wishlistCount } = useWishlist();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menus whenever the route changes. Adjusting state during render
  // (rather than in an effect) avoids a second render pass showing the old
  // menu open on the new page.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenDropdown(null);
    setMenuOpen(false);
  }

  // Keyboard shortcut: "/" focuses search, as on most storefronts.
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openMenu = (label: string) => {
    window.clearTimeout(closeTimer.current);
    setOpenDropdown(label);
  };
  const scheduleClose = () => {
    closeTimer.current = window.setTimeout(() => setOpenDropdown(null), 140);
  };

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 border-b bg-ivory/95 backdrop-blur-sm transition-shadow duration-300",
          scrolled ? "border-taupe shadow-[var(--shadow-soft)]" : "border-transparent",
        )}
      >
        <div className="container-amsah flex h-16 items-center gap-3 sm:h-[72px]">
          {/* Mobile: menu */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="-ml-2 p-2 text-espresso lg:hidden"
          >
            <Menu aria-hidden className="h-5 w-5" />
          </button>

          <Logo priority className="lg:mr-2" />

          {/* Desktop navigation */}
          <nav aria-label="Main" className="ml-6 hidden flex-1 lg:block">
            <ul className="flex items-center gap-7">
              {mainNav.map((item) => (
                <li
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => item.children && openMenu(item.label)}
                  onMouseLeave={scheduleClose}
                >
                  <Link
                    href={item.href}
                    data-active={isActive(item.href)}
                    aria-expanded={item.children ? openDropdown === item.label : undefined}
                    onFocus={() => item.children && openMenu(item.label)}
                    className={cn(
                      "link-underline py-2 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors",
                      item.accent ? "text-rose hover:text-espresso" : "text-espresso hover:text-charcoal",
                    )}
                  >
                    {item.label}
                  </Link>

                  {item.children && openDropdown === item.label && (
                    <div
                      className="animate-fade-in absolute left-1/2 top-full z-10 w-56 -translate-x-1/2 pt-3"
                      onMouseEnter={() => openMenu(item.label)}
                      onMouseLeave={scheduleClose}
                    >
                      <ul className="border border-taupe bg-white py-2 shadow-[var(--shadow-raised)]">
                        <li>
                          <Link
                            href={item.href}
                            className="block px-5 py-2 text-[13px] font-medium text-espresso transition-colors hover:bg-ivory"
                          >
                            All {item.label}
                          </Link>
                        </li>
                        {item.children.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className="block px-5 py-2 text-[13px] text-charcoal transition-colors hover:bg-ivory hover:text-espresso"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* Actions */}
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="p-2.5 text-espresso transition-colors hover:text-charcoal"
            >
              <Search aria-hidden className="h-[18px] w-[18px]" />
            </button>

            <Link
              href={user ? "/account" : "/login"}
              aria-label={user ? "Your account" : "Sign in"}
              className="hidden p-2.5 text-espresso transition-colors hover:text-charcoal sm:block"
            >
              <User aria-hidden className="h-[18px] w-[18px]" />
            </Link>

            <Link
              href="/wishlist"
              aria-label={`Wishlist${wishlistCount ? `, ${wishlistCount} items` : ""}`}
              className="relative p-2.5 text-espresso transition-colors hover:text-charcoal"
            >
              <Heart aria-hidden className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && <CountBadge count={wishlistCount} />}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open bag${cart.itemCount ? `, ${cart.itemCount} items` : ", empty"}`}
              className="relative p-2.5 text-espresso transition-colors hover:text-charcoal"
            >
              <ShoppingBag aria-hidden className="h-[18px] w-[18px]" />
              {cart.itemCount > 0 && <CountBadge count={cart.itemCount} />}
            </button>
          </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} user={user} />
    </>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span
      aria-hidden
      className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-medium leading-none text-ivory"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
