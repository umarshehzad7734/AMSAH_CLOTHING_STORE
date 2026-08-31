"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { mergeLocalWishlistAction, toggleWishlistAction } from "@/app/actions/wishlist";
import { useToast } from "@/components/ui/toast";
import {
  clearLocalWishlist,
  getLocalWishlist,
  getServerWishlistSnapshot,
  setLocalWishlist,
  subscribeLocalWishlist,
} from "@/lib/local-wishlist";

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

/**
 * Signed-in customers get a database-backed wishlist; guests get one in
 * localStorage, which is merged into their account the first time they sign in.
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
  const { toast } = useToast();
  const router = useRouter();

  // Guest wishlist: read straight from the external store, no local copy.
  const localIds = React.useSyncExternalStore(
    subscribeLocalWishlist,
    getLocalWishlist,
    getServerWishlistSnapshot,
  );

  // Account wishlist: seeded from the server, then updated optimistically.
  const [accountIds, setAccountIds] = React.useState<string[]>(initialIds);
  const [lastServerIds, setLastServerIds] = React.useState(initialIds);
  if (lastServerIds !== initialIds) {
    setLastServerIds(initialIds);
    setAccountIds(initialIds);
  }

  const mergedRef = React.useRef(false);

  // Fold any guest wishlist into the account, once per session. setState here
  // happens in a promise callback, after the effect body has finished.
  React.useEffect(() => {
    if (!isAuthenticated || mergedRef.current) return;
    const local = getLocalWishlist();
    if (local.length === 0) return;

    mergedRef.current = true;
    void mergeLocalWishlistAction(local).then((result) => {
      clearLocalWishlist();
      if (result.merged > 0) {
        setAccountIds((current) => [...new Set([...current, ...local])]);
        router.refresh();
      }
    });
  }, [isAuthenticated, router]);

  const ids = React.useMemo(
    () => new Set(isAuthenticated ? accountIds : localIds),
    [isAuthenticated, accountIds, localIds],
  );

  const toggle = React.useCallback(
    async (productId: string, productName?: string) => {
      const wasActive = ids.has(productId);

      if (!isAuthenticated) {
        const next = wasActive
          ? [...ids].filter((id) => id !== productId)
          : [...ids, productId];
        setLocalWishlist(next);
        toast({
          title: wasActive ? "Removed from wishlist" : "Saved to wishlist",
          description: "Sign in to keep your wishlist across devices.",
          tone: "info",
        });
        return;
      }

      // Optimistic flip so the heart responds immediately.
      setAccountIds((current) =>
        wasActive ? current.filter((id) => id !== productId) : [...current, productId],
      );

      const result = await toggleWishlistAction(productId);
      if (!result.ok) {
        setAccountIds((current) =>
          wasActive ? [...current, productId] : current.filter((id) => id !== productId),
        );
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
