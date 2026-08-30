import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { FloatingContact } from "@/components/layout/floating-contact";
import { CartProvider } from "@/components/providers/cart-provider";
import { WishlistProvider } from "@/components/providers/wishlist-provider";
import { ToastProvider } from "@/components/ui/toast";
import { getCurrentUser } from "@/lib/auth";
import { getCart } from "@/server/cart";
import { getWishlistProductIds } from "@/server/wishlist";
import { generalEnquiryMessage, telLink, whatsappLink } from "@/lib/contact-links";

/**
 * Storefront shell. Cart and wishlist state is read on the server and handed
 * to the client providers, so the first paint already has the right counts.
 */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [user, cart, wishlistIds] = await Promise.all([
    getCurrentUser(),
    getCart(),
    getWishlistProductIds(),
  ]);

  return (
    <ToastProvider>
      <WishlistProvider initialIds={wishlistIds} isAuthenticated={!!user}>
        <CartProvider initialCart={cart}>
          <a
            href="#main"
            className="sr-only-focusable absolute left-4 top-4 z-[100] bg-espresso px-4 py-2 text-[13px] text-ivory"
          >
            Skip to content
          </a>

          <div className="flex min-h-screen flex-col">
            <AnnouncementBar />
            <Header user={user} />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>

          <CartDrawer />
          <FloatingContact
            whatsappHref={whatsappLink(generalEnquiryMessage())}
            telHref={telLink()}
          />
        </CartProvider>
      </WishlistProvider>
    </ToastProvider>
  );
}
