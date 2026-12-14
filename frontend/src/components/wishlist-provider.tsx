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
import { useAuth } from "@/components/auth-provider";
import type { WishlistEntry } from "@/types/store";

interface WishlistContextValue {
  entries: WishlistEntry[];
  ids: Set<number>;
  loading: boolean;
  toggle: (productId: number) => Promise<boolean>;
  remove: (productId: number) => Promise<void>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { token, ready } = useAuth();
  const [entries, setEntries] = useState<WishlistEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (token === null) {
      setEntries([]);

      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest<WishlistEntry[]>("/wishlist", {
        token,
      });
      setEntries(response.data);
    } catch {
      // Keep the current list when the request fails.
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    refresh();
  }, [ready, refresh]);

  const toggle = useCallback(
    async (productId: number) => {
      if (token === null) {
        throw new Error("Authentication required");
      }

      const response = await apiRequest<{ in_wishlist: boolean }>(
        "/wishlist/toggle",
        { method: "POST", token, body: { product_id: productId } },
      );

      await refresh();

      return response.data.in_wishlist;
    },
    [token, refresh],
  );

  const remove = useCallback(
    async (productId: number) => {
      if (token === null) {
        return;
      }

      await apiRequest(`/wishlist/${productId}`, { method: "DELETE", token });
      setEntries((current) =>
        current.filter((entry) => entry.product?.id !== productId),
      );
    },
    [token],
  );

  const ids = useMemo(
    () =>
      new Set(
        entries
          .map((entry) => entry.product?.id)
          .filter((id): id is number => typeof id === "number"),
      ),
    [entries],
  );

  const value = useMemo(
    () => ({ entries, ids, loading, toggle, remove, refresh }),
    [entries, ids, loading, toggle, remove, refresh],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);

  if (context === null) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
