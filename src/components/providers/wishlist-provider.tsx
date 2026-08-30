"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { mergeLocalWishlistAction, toggleWishlistAction } from "@/app/actions/wishlist";
import { useToast } from "@/components/ui/toast";

const LOCAL_KEY = "amsah_wishlist";

type WishlistContextValue = {
  ids: Set<string>;
  has: (productId: string) => boolean;
  toggle: (productId: string, productName?: string) => Promise<void>;
  count: number;
};

const WishlistContext = React.createContext<WishlistContextValue | null>(null);

export function useWishlist() {
  const ctx = React.useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return ctx;
}

function readLocal(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(ids: string[]) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(ids.slice(0, 200)));
  } catch {
    // Storage can be unavailable (private mode); the wishlist simply won't persist.
  }
}

/**
 * Signed-in customers get a database-backed wishlist. Guests get a
 * localStorage one, which is merged into their account on first sign-in.
 */
export function WishlistProvider({
  initialIds,
  isAuthenticated,
  children,
}: {
  initialIds: string[];
  isAuthenticated: boolean;
  children: React.ReactNode;
}) {
  const [ids, setIds] = React.useState<Set<string>>(() => new Set(initialIds));
  const { toast } = useToast();
  const router = useRouter();
  const mergedRef = React.useRef(false);

  React.useEffect(() => {
    if (isAuthenticated) {
      // Fold any guest wishlist into the account exactly once per session.
      const local = readLocal();
      if (local.length > 0 && !mergedRef.current) {
        mergedRef.current = true;
        void mergeLocalWishlistAction(local).then((result) => {
          writeLocal([]);
          if (result.merged > 0) {
            setIds((current) => new Set([...current, ...local]));
            router.refresh();
          }
        });
      }
      setIds(new Set(initialIds));
    } else {
      setIds(new Set(readLocal()));
    }
  }, [isAuthenticated, initialIds, router]);

  const toggle = React.useCallback(
    async (productId: string, productName?: string) => {
      const wasActive = ids.has(productId);

      // Optimistic flip so the heart responds immediately.
      setIds((current) => {
        const next = new Set(current);
        if (wasActive) next.delete(productId);
        else next.add(productId);
        if (!isAuthenticated) writeLocal([...next]);
        return next;
      });

      if (!isAuthenticated) {
        toast({
          title: wasActive ? "Removed from wishlist" : "Saved to wishlist",
          description: "Sign in to keep your wishlist across devices.",
          tone: "info",
        });
        return;
      }

      const result = await toggleWishlistAction(productId);
      if (!result.ok) {
        // Roll the optimistic change back.
        setIds((current) => {
          const next = new Set(current);
          if (wasActive) next.add(productId);
          else next.delete(productId);
          return next;
        });
        toast({ title: result.message ?? "Could not update your wishlist.", tone: "error" });
        return;
      }

      toast({
        title: result.message ?? (result.active ? "Saved to wishlist" : "Removed from wishlist"),
        description: productName,
        tone: "success",
      });
    },
    [ids, isAuthenticated, toast],
  );

  const value = React.useMemo<WishlistContextValue>(
    () => ({
      ids,
      has: (productId: string) => ids.has(productId),
      toggle,
      count: ids.size,
    }),
    [ids, toggle],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
