import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type Persistence,
  type User
} from 'firebase/auth';
import { get, ref, set, type Database } from 'firebase/database';

export type UserRole = 'patient' | 'doctor' | null;

export interface UserProfile {
  role?: UserRole;
  email?: string;
  createdAt?: string;
}

export interface AuthService {
  observeSession: (
    onSession: (user: User | null, role: UserRole) => void,
    onLoading?: () => void
  ) => () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: Exclude<UserRole, null>) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

export interface AuthServiceDeps {
  browserLocalPersistence: Persistence;
  setPersistence: typeof setPersistence;
  onAuthStateChanged: typeof onAuthStateChanged;
  signInWithEmailAndPassword: typeof signInWithEmailAndPassword;
  createUserWithEmailAndPassword: typeof createUserWithEmailAndPassword;
  sendPasswordResetEmail: typeof sendPasswordResetEmail;
  signOut: typeof signOut;
  ref: typeof ref;
  get: typeof get;
  set: typeof set;
}

const defaultDeps: AuthServiceDeps = {
  browserLocalPersistence,
  setPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  ref,
  get,
  set
};

export function createAuthService(auth: Auth, database: Database, deps: Partial<AuthServiceDeps> = {}): AuthService {
  const resolved = { ...defaultDeps, ...deps };

  const loadUserRole = async (userId: string): Promise<UserRole> => {
    console.log(`[loadUserRole] Initiating fetch for userId: ${userId}`);
    const fetchPromise = (async () => {
      const snapshot = await resolved.get(resolved.ref(database, `users/${userId}`));
      const profile = snapshot.val() as UserProfile | null;
      console.log(`[loadUserRole] Database fetched profile:`, profile);
      return profile?.role ?? null;
    })();

    const timeoutPromise = new Promise<UserRole>((_, reject) => {
      setTimeout(() => reject(new Error('Firebase Realtime Database timeout')), 2500);
    });

    return Promise.race([fetchPromise, timeoutPromise]);
  };

  const observeSession = (
    onSession: (user: User | null, role: UserRole) => void,
    onLoading?: () => void
  ): (() => void) => {
    void resolved.setPersistence(auth, resolved.browserLocalPersistence);

    let currentSessionId = 0;
    let active = true;
    let lastUserUid: string | null = null;

    const unsubscribe = resolved.onAuthStateChanged(auth, (user) => {
      console.log(`[observeSession] onAuthStateChanged fired. User: ${user ? user.email + ' (' + user.uid + ')' : 'null'}`);
      void (async () => {
        currentSessionId++;
        const thisSessionId = currentSessionId;

        const userUid = user ? user.uid : null;
        if (userUid !== lastUserUid) {
          console.log(`[observeSession] User UID changed: ${lastUserUid} -> ${userUid}. Triggering onLoading.`);
          lastUserUid = userUid;
          if (active) {
            onLoading?.();
          }
        }

        if (!user) {
          console.log(`[observeSession] No authenticated user. Triggering onSession(null, null).`);
          if (active) {
            onSession(null, null);
          }
          return;
        }

        try {
          const role = await loadUserRole(user.uid);
          console.log(`[observeSession] loadUserRole succeeded for user: ${user.email}. Role: ${role}. Triggering onSession.`);
          if (active && thisSessionId === currentSessionId) {
            onSession(user, role);
          }
        } catch (err) {
          console.warn(`[observeSession] loadUserRole failed or timed out. Error:`, err, `Failing over to role: null. Triggering onSession.`);
          if (active && thisSessionId === currentSessionId) {
            onSession(user, null);
          }
        }
      })();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  };

  const signIn = async (email: string, password: string): Promise<void> => {
    await resolved.signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string, role: Exclude<UserRole, null>): Promise<void> => {
    const credential = await resolved.createUserWithEmailAndPassword(auth, email, password);

    await resolved.set(resolved.ref(database, `users/${credential.user.uid}`), {
      email,
      role,
      createdAt: new Date().toISOString()
    } satisfies UserProfile);
  };

  const resetPassword = async (email: string): Promise<void> => {
    await resolved.sendPasswordResetEmail(auth, email);
  };

  const logout = async (): Promise<void> => {
    await resolved.signOut(auth);
  };

  return {
    observeSession,
    signIn,
    signUp,
    resetPassword,
    logout
  };
}
