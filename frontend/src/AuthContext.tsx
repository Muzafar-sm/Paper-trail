import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, getStoredToken, onUnauthorized, setStoredToken } from "./api";
import type { User } from "./types";

interface AuthContextValue {
  user: User | null;
  users: User[];
  token: string | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  signup: (input: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => Promise<void>;
  signin: (email: string, password: string) => Promise<void>;
  demoLogin: (account: "alice" | "bob" | "carol") => Promise<void>;
  signout: () => void;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setUsers([]);
  }, []);

  const applyAuth = useCallback(async (accessToken: string, nextUser: User) => {
    setStoredToken(accessToken);
    setToken(accessToken);
    setUser(nextUser);
    setError(null);
    try {
      const all = await api.listUsers();
      setUsers(all);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      clearSession();
    });
    return () => {
      unsubscribe();
    };
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      if (!token) {
        setLoading(false);
        setUser(null);
        return;
      }
      setLoading(true);
      try {
        const me = await api.me();
        if (cancelled) return;
        setUser(me);
        const all = await api.listUsers();
        if (!cancelled) setUsers(all);
        setError(null);
      } catch {
        if (!cancelled) {
          clearSession();
          setError(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  const signup = useCallback(
    async (input: {
      full_name: string;
      email: string;
      password: string;
      confirm_password: string;
    }) => {
      const res = await api.signup(input);
      await applyAuth(res.access_token, res.user);
    },
    [applyAuth],
  );

  const signin = useCallback(
    async (email: string, password: string) => {
      const res = await api.signin({ email, password });
      await applyAuth(res.access_token, res.user);
    },
    [applyAuth],
  );

  const demoLogin = useCallback(
    async (account: "alice" | "bob" | "carol") => {
      const res = await api.demoLogin(account);
      await applyAuth(res.access_token, res.user);
    },
    [applyAuth],
  );

  const signout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const refreshUsers = useCallback(async () => {
    const all = await api.listUsers();
    setUsers(all);
  }, []);

  const value = useMemo(
    () => ({
      user,
      users,
      token,
      loading,
      error,
      isAuthenticated: Boolean(token && user),
      signup,
      signin,
      demoLogin,
      signout,
      refreshUsers,
    }),
    [user, users, token, loading, error, signup, signin, demoLogin, signout, refreshUsers],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** @deprecated Use useAuth — kept temporarily for SharePanel migration */
export function useUser() {
  const auth = useAuth();
  return {
    users: auth.users,
    currentUser: auth.user,
    userId: auth.user?.id ?? "",
    setUserId: () => undefined,
    loading: auth.loading,
    error: auth.error,
  };
}
