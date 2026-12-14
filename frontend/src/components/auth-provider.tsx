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
import { apiRequest, ApiError } from "@/lib/api";
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  storeSession,
} from "@/lib/session";
import type { User } from "@/types/store";

interface AuthResponse {
  token: string;
  token_type: string;
  user: User;
}

interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  ready: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const storedToken = getStoredToken();

    if (storedToken === null) {
      setReady(true);

      return;
    }

    setToken(storedToken);
    setUser(getStoredUser());

    apiRequest<User>("/auth/me", { token: storedToken })
      .then((response) => {
        setUser(response.data);
        storeSession(storedToken, response.data);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          clearSession();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        setReady(true);
      });
  }, []);

  const refresh = useCallback(async () => {
    const currentToken = getStoredToken();

    if (currentToken === null) {
      setUser(null);
      setToken(null);

      return;
    }

    const response = await apiRequest<User>("/auth/me", {
      token: currentToken,
    });
    setUser(response.data);
    storeSession(currentToken, response.data);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });

    storeSession(response.data.token, response.data.user);
    setToken(response.data.token);
    setUser(response.data.user);

    return response.data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: payload,
    });

    storeSession(response.data.token, response.data.user);
    setToken(response.data.token);
    setUser(response.data.user);

    return response.data.user;
  }, []);

  const logout = useCallback(async () => {
    const currentToken = getStoredToken();

    if (currentToken !== null) {
      try {
        await apiRequest("/auth/logout", {
          method: "POST",
          token: currentToken,
        });
      } catch {
        // A local sign-out is enough even if the API cannot be reached.
      }
    }

    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const isAdmin = useMemo(
    () =>
      user?.roles?.some((role) =>
        ["admin", "manager", "staff"].includes(role),
      ) ?? false,
    [user],
  );

  const value = useMemo(
    () => ({ user, token, ready, isAdmin, login, register, logout, refresh }),
    [user, token, ready, isAdmin, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
