"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiRequest } from "@/lib/api";
import { getCartSessionId } from "@/lib/session";
import { useAuth } from "@/components/auth-provider";
import type { Cart, CartPayload, CartSummary } from "@/types/store";

interface CartContextValue {
  cart: Cart | null;
  summary: CartSummary | null;
  itemCount: number;
  loading: boolean;
  mutating: boolean;
  refresh: (deliveryZoneId?: number) => Promise<void>;
  addItem: (variantId: number, quantity: number) => Promise<void>;
  updateItem: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clear: () => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [summary, setSummary] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);

  const request = useCallback(
    async <T,>(
      path: string,
      options: Parameters<typeof apiRequest>[1] = {},
    ) => {
      const response = await apiRequest<T>(path, {
        ...options,
        token,
        headers: {
          "X-Cart-Session": getCartSessionId(),
          ...(options.headers ?? {}),
        },
      });

      return response.data;
    },
    [token],
  );

  const applyPayload = useCallback((payload: CartPayload) => {
    setCart(payload.cart);
    setSummary(payload.summary);
  }, []);

  const refresh = useCallback(
    async (deliveryZoneId?: number) => {
      setLoading(true);

      try {
        const payload = await request<CartPayload>(
          `/cart${deliveryZoneId ? `?delivery_zone_id=${deliveryZoneId}` : ""}`,
        );
        applyPayload(payload);
      } finally {
        setLoading(false);
      }
    },
    [request, applyPayload],
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    let cancelled = false;

    async function boot(): Promise<void> {
      if (token !== null) {
        try {
          await apiRequest("/cart/merge", {
            method: "POST",
            token,
            body: { session_id: getCartSessionId() },
          });
        } catch {
          // Merging is best-effort; the member cart still loads below.
        }
      }

      if (cancelled) {
        return;
      }

      try {
        const payload = await request<CartPayload>("/cart");
        if (!cancelled) {
          applyPayload(payload);
        }
      } catch {
        // The cart is presented empty when the API is unavailable.
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    boot();

    return () => {
      cancelled = true;
    };
  }, [ready, token, request, applyPayload]);

  const addItem = useCallback(
    async (variantId: number, quantity: number) => {
      setMutating(true);

      try {
        const payload = await request<CartPayload>("/cart/items", {
          method: "POST",
          body: { variant_id: variantId, quantity },
        });
        applyPayload(payload);
      } finally {
        setMutating(false);
      }
    },
    [request, applyPayload],
  );

  const updateItem = useCallback(
    async (itemId: number, quantity: number) => {
      setMutating(true);

      try {
        const payload = await request<CartPayload>(`/cart/items/${itemId}`, {
          method: "PATCH",
          body: { quantity },
        });
        applyPayload(payload);
      } finally {
        setMutating(false);
      }
    },
    [request, applyPayload],
  );

  const removeItem = useCallback(
    async (itemId: number) => {
      setMutating(true);

      try {
        const payload = await request<CartPayload>(`/cart/items/${itemId}`, {
          method: "DELETE",
        });
        applyPayload(payload);
      } finally {
        setMutating(false);
      }
    },
    [request, applyPayload],
  );

  const clear = useCallback(async () => {
    setMutating(true);

    try {
      const payload = await request<CartPayload>("/cart", { method: "DELETE" });
      applyPayload(payload);
    } finally {
      setMutating(false);
    }
  }, [request, applyPayload]);

  const applyCoupon = useCallback(
    async (code: string) => {
      setMutating(true);

      try {
        const payload = await request<CartPayload>("/cart/coupon", {
          method: "POST",
          body: { code },
        });
        applyPayload(payload);
      } finally {
        setMutating(false);
      }
    },
    [request, applyPayload],
  );

  const removeCoupon = useCallback(async () => {
    setMutating(true);

    try {
      const payload = await request<CartPayload>("/cart/coupon", {
        method: "DELETE",
      });
      applyPayload(payload);
    } finally {
      setMutating(false);
    }
  }, [request, applyPayload]);

  const value = useMemo(
    () => ({
      cart,
      summary,
      itemCount: cart?.item_count ?? 0,
      loading,
      mutating,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
      applyCoupon,
      removeCoupon,
    }),
    [
      cart,
      summary,
      loading,
      mutating,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
      applyCoupon,
      removeCoupon,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (context === null) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
