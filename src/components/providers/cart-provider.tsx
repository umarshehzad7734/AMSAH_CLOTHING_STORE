"use client";

import * as React from "react";
import {
  addToCartAction,
  clearCartAction,
  refreshCartAction,
  removeCartItemAction,
  updateCartItemAction,
} from "@/app/actions/cart";
import type { CartSummary } from "@/server/cart";
import { useToast } from "@/components/ui/toast";

type CartContextValue = {
  cart: CartSummary;
  pending: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (variantId: string, quantity?: number) => Promise<boolean>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
};

const CartContext = React.createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

export function CartProvider({
  initialCart,
  children,
}: {
  initialCart: CartSummary;
  children: React.ReactNode;
}) {
  const [cart, setCart] = React.useState(initialCart);
  const [pending, startTransition] = React.useTransition();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const { toast } = useToast();

  // Keep the client in step when a server render produces a newer cart (e.g.
  // after checkout clears it, or after signing in merges a guest cart). Done
  // during render so the stale cart is never painted.
  const [lastServerCart, setLastServerCart] = React.useState(initialCart);
  if (lastServerCart !== initialCart) {
    setLastServerCart(initialCart);
    setCart(initialCart);
  }

  const openDrawer = React.useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = React.useCallback(() => setDrawerOpen(false), []);

  const addItem = React.useCallback(
    async (variantId: string, quantity = 1) => {
      const result = await addToCartAction({ variantId, quantity });
      setCart(result.cart);
      if (result.ok) {
        if (result.message) toast({ title: result.message, tone: "success" });
        setDrawerOpen(true);
      } else if (result.message) {
        toast({ title: result.message, tone: "error" });
      }
      return result.ok;
    },
    [toast],
  );

  const updateItem = React.useCallback(
    async (itemId: string, quantity: number) => {
      // Optimistic update keeps the quantity stepper feeling instant.
      setCart((current) => ({
        ...current,
        lines: current.lines.map((line) =>
          line.itemId === itemId
            ? { ...line, quantity, lineTotal: line.unitPrice * quantity }
            : line,
        ),
      }));
      const result = await updateCartItemAction({ itemId, quantity });
      setCart(result.cart);
      if (!result.ok && result.message) toast({ title: result.message, tone: "error" });
      else if (result.message) toast({ title: result.message, tone: "info" });
    },
    [toast],
  );

  const removeItem = React.useCallback(
    async (itemId: string) => {
      const result = await removeCartItemAction(itemId);
      setCart(result.cart);
      if (result.message) toast({ title: result.message, tone: result.ok ? "info" : "error" });
    },
    [toast],
  );

  const clear = React.useCallback(async () => {
    const result = await clearCartAction();
    setCart(result.cart);
  }, []);

  const refresh = React.useCallback(async () => {
    setCart(await refreshCartAction());
  }, []);

  const value = React.useMemo<CartContextValue>(
    () => ({
      cart,
      pending,
      drawerOpen,
      openDrawer,
      closeDrawer,
      addItem: (variantId, quantity) =>
        new Promise<boolean>((resolve) => {
          startTransition(async () => resolve(await addItem(variantId, quantity)));
        }),
      updateItem: (itemId, quantity) =>
        new Promise<void>((resolve) => {
          startTransition(async () => {
            await updateItem(itemId, quantity);
            resolve();
          });
        }),
      removeItem: (itemId) =>
        new Promise<void>((resolve) => {
          startTransition(async () => {
            await removeItem(itemId);
            resolve();
          });
        }),
      clear,
      refresh,
    }),
    [cart, pending, drawerOpen, openDrawer, closeDrawer, addItem, updateItem, removeItem, clear, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
