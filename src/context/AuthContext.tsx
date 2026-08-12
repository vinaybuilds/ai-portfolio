import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react';
import type { PlanId, User } from '../types';
import { getPlan } from '../data/plans';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, name?: string) => void;
  loginWithProvider: (provider: 'google' | 'apple') => void;
  register: (name: string, email: string, password: string) => void;
  logout: () => void;
  setPlan: (plan: PlanId) => void;
  addCredits: (amount: number) => void;
  spendCredits: (amount: number) => boolean;
  connectClosely: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = 'outnow_user';

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function saveUser(user: User | null) {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_KEY);
}

function makeUser(partial: Partial<User> & Pick<User, 'name' | 'email'>): User {
  const plan = partial.plan ?? 'free';
  const planData = getPlan(plan);
  return {
    id: partial.id ?? `u-${Date.now()}`,
    name: partial.name,
    email: partial.email,
    plan,
    credits: partial.credits ?? planData.credits,
    closelyConnected: partial.closelyConnected ?? false,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadUser());

  const persist = useCallback((next: User | null) => {
    setUser(next);
    saveUser(next);
  }, []);

  const login = useCallback(
    (email: string, _password: string, name?: string) => {
      persist(
        makeUser({
          name: name || email.split('@')[0],
          email,
          plan: 'free',
        }),
      );
    },
    [persist],
  );

  const loginWithProvider = useCallback(
    (provider: 'google' | 'apple') => {
      const label = provider === 'google' ? 'Google User' : 'Apple User';
      persist(
        makeUser({
          name: label,
          email: `${provider}@outnow.ai`,
          plan: 'free',
        }),
      );
    },
    [persist],
  );

  const register = useCallback(
    (name: string, email: string, _password: string) => {
      persist(makeUser({ name, email, plan: 'free' }));
    },
    [persist],
  );

  const logout = useCallback(() => persist(null), [persist]);

  const setPlan = useCallback(
    (plan: PlanId) => {
      if (!user) return;
      const planData = getPlan(plan);
      persist({
        ...user,
        plan,
        credits: Math.max(user.credits, planData.credits),
      });
    },
    [persist, user],
  );

  const addCredits = useCallback(
    (amount: number) => {
      if (!user) return;
      persist({ ...user, credits: user.credits + amount });
    },
    [persist, user],
  );

  const spendCredits = useCallback(
    (amount: number) => {
      if (!user || user.credits < amount) return false;
      persist({ ...user, credits: user.credits - amount });
      return true;
    },
    [persist, user],
  );

  const connectClosely = useCallback(() => {
    if (!user) return;
    persist({ ...user, closelyConnected: true });
  }, [persist, user]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      login,
      loginWithProvider,
      register,
      logout,
      setPlan,
      addCredits,
      spendCredits,
      connectClosely,
    }),
    [user, login, loginWithProvider, register, logout, setPlan, addCredits, spendCredits, connectClosely],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
