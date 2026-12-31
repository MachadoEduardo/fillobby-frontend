import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  api,
  getStoredToken,
  onUnauthorized,
  onSessionUpdated,
  refreshSession,
  setStoredToken,
  setStoredUser,
} from "./api";
import type { PublicUser } from "./api-types";

interface AuthContextValue {
  user: PublicUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSessionUnavailable: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  updateUser: (user: PublicUser) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionUnavailable, setIsSessionUnavailable] = useState(false);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setStoredUser(null);
    setToken(null);
    setUser(null);
    setIsSessionUnavailable(false);
    queryClient.clear();
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateUser = useCallback((nextUser: PublicUser) => {
    setStoredUser(nextUser);
    setUser(nextUser);
  }, []);

  const refresh = useCallback(async () => {
    // Visitante sem conta aberta não tem o que limpar, e limpar cancelaria as buscas públicas.
    const hadSession = getStoredToken() !== null;
    setIsLoading(true);
    try {
      const data = await refreshSession();
      setIsSessionUnavailable(false);
      if (data) {
        setUser(data.user);
        setToken(data.token);
      } else if (hadSession) {
        clearSession();
      }
    } catch {
      setIsSessionUnavailable(true);
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    window.localStorage.removeItem("fillobby.token");
    window.localStorage.removeItem("fillobby.user");
    void refresh();
    const off = onUnauthorized(clearSession);
    const offSession = onSessionUpdated((nextToken, nextUser) => {
      setToken(nextToken);
      setUser(nextUser);
    });
    return () => {
      off();
      offSession();
    };
  }, [refresh, clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.auth.login({ email, password });
    setStoredToken(data.token);
    setStoredUser(data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token && user),
      isSessionUnavailable,
      login,
      updateUser,
      logout,
      refresh,
    }),
    [user, token, isLoading, isSessionUnavailable, login, updateUser, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
