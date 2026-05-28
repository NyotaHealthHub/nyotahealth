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
        console.log(`[AuthContext] onSession callback received. User: ${currentUser?.email}, Role: ${currentRole}. Setting loading: false.`);
        setUser(currentUser);
        setRole(currentRole);
        setLoading(false);
      },
      () => {
        console.log(`[AuthContext] onLoading callback received. Setting loading: true.`);
        setLoading(true);
      }
    );

    return () => unsubscribe();
  }, [authService]);

  const signIn = async (email: string, password: string): Promise<void> => {
    console.log(`[AuthContext] signIn Action called for email: ${email}`);
    await authService.signIn(email, password);
  };

  const signUp = async (email: string, password: string, nextRole: Exclude<UserRole, null>): Promise<void> => {
    console.log(`[AuthContext] signUp Action called for email: ${email}, role: ${nextRole}`);
    await authService.signUp(email, password, nextRole);
    setRole(nextRole);
  };

  const resetPassword = async (email: string): Promise<void> => {
    await authService.resetPassword(email);
  };

  const logout = async (): Promise<void> => {
    await authService.logout();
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
