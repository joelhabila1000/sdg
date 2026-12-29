import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, rememberCsrfToken } from "../lib/api";
import type { AuthUser } from "../lib/types";

interface MeResponse {
  authenticated: boolean;
  user: AuthUser | null;
  csrfToken: string | null;
  sdgIds: string[];
}

interface LoginResponse {
  mfaRequired: boolean;
  user?: AuthUser;
  csrfToken?: string;
  sdgIds?: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  sdgIds: string[];
  loading: boolean;
  login: (email: string, password: string) => Promise<{ mfaRequired: boolean }>;
  verifyMfa: (code: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [sdgIds, setSdgIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const me = await api<MeResponse>("/api/auth/me");
      setUserState(me.authenticated ? me.user : null);
      setSdgIds(me.sdgIds ?? []);
      rememberCsrfToken(me.csrfToken);
    } catch {
      setUserState(null);
      setSdgIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (res.mfaRequired) {
      return { mfaRequired: true };
    }
    if (res.user) {
      setUserState(res.user);
      setSdgIds(res.sdgIds ?? []);
      rememberCsrfToken(res.csrfToken);
    }
    return { mfaRequired: false };
  }, []);

  const verifyMfa = useCallback(async (code: string) => {
    const res = await api<LoginResponse>("/api/auth/mfa/verify", {
      method: "POST",
      body: { code },
    });
    if (res.user) {
      setUserState(res.user);
      setSdgIds(res.sdgIds ?? []);
      rememberCsrfToken(res.csrfToken);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, clear local state.
    }
    setUserState(null);
    setSdgIds([]);
  }, []);

  const setUser = useCallback((u: AuthUser) => setUserState(u), []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, sdgIds, loading, login, verifyMfa, logout, refresh, setUser }),
    [user, sdgIds, loading, login, verifyMfa, logout, refresh, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
