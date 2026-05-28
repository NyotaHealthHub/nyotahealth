import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { auth, database } from '../services/firebase.js';
import { createAuthService, type UserRole } from '../services/auth.js';

export interface AuthContextValue {
  user: import('firebase/auth').User | null;
  role: UserRole;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: Exclude<UserRole, null>) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<import('firebase/auth').User | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);

  const authService = useMemo(() => createAuthService(auth, database), []);

  useEffect(() => {
    const unsubscribe = authService.observeSession(
      (currentUser, currentRole) => {
        setUser(currentUser);
        setRole(currentRole);
        setLoading(false);
      },
      () => {
        setLoading(true);
      }
    );

    return () => unsubscribe();
  }, [authService]);

  const signIn = async (email: string, password: string): Promise<void> => {
    setLoading(true);
    try {
      await authService.signIn(email, password);
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const signUp = async (email: string, password: string, nextRole: Exclude<UserRole, null>): Promise<void> => {
    setLoading(true);
    try {
      await authService.signUp(email, password, nextRole);
      setRole(nextRole);
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    await authService.resetPassword(email);
  };

  const logout = async (): Promise<void> => {
    setLoading(true);
    try {
      await authService.logout();
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({ user, role, loading, signIn, signUp, resetPassword, logout }),
    [user, role, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return value;
}
