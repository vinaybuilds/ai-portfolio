import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from 'react';
import type { PlanId, PublicUser } from '../types';
import { api, getToken, setToken } from '../lib/api';

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithProvider: (provider: 'google' | 'apple') => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setPlan: (plan: PlanId) => Promise<void>;
  addCredits: (packId: string) => Promise<void>;
  connectClosely: (apiKey?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    const data = await api<{ user: PublicUser }>('/me');
    setUser(data.user);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (getToken()) await refreshUser();
      } catch {
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; user: PublicUser }>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    setUser(data.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const data = await api<{ token: string; user: PublicUser }>('/auth/register', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ name, email, password }),
    });
    setToken(data.token);
    setUser(data.user);
  }, []);

  const loginWithProvider = useCallback(async (provider: 'google' | 'apple') => {
    const data = await api<{ token: string; user: PublicUser }>('/auth/oauth', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ provider }),
    });
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const setPlan = useCallback(async (plan: PlanId) => {
    const data = await api<{ user: PublicUser }>('/plan', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
    setUser(data.user);
  }, []);

  const addCredits = useCallback(async (packId: string) => {
    const data = await api<{ user: PublicUser }>('/credits/buy', {
      method: 'POST',
      body: JSON.stringify({ packId }),
    });
    setUser(data.user);
  }, []);

  const connectClosely = useCallback(async (apiKey?: string) => {
    const data = await api<{ user: PublicUser }>('/closely/connect', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    });
    setUser(data.user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      loading,
      login,
      loginWithProvider,
      register,
      logout,
      setPlan,
      addCredits,
      connectClosely,
      refreshUser,
      setUser,
    }),
    [
      user,
      loading,
      login,
      loginWithProvider,
      register,
      logout,
      setPlan,
      addCredits,
      connectClosely,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
