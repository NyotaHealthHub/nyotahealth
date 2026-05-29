import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getFriendlyAuthErrorMessage } from '../../src/lib/authErrors.js';

import { createAuthService, type AuthServiceDeps } from '../../src/services/auth.js';

function createFakeDeps() {
  const calls: Array<{ type: string; args: unknown[] }> = [];
  let authCallback: ((user: { uid: string } | null) => void | Promise<void>) | undefined;

  const deps: Partial<AuthServiceDeps> = {
    browserLocalPersistence: {} as never,
    setPersistence: async () => {
      calls.push({ type: 'setPersistence', args: [] });
    },
    onAuthStateChanged: (_auth, callback) => {
      authCallback = callback;
      calls.push({ type: 'onAuthStateChanged', args: [] });
      return () => {
        calls.push({ type: 'unsubscribe', args: [] });
      };
    },
    signInWithEmailAndPassword: async (_auth, email: string, password: string) => {
      calls.push({ type: 'signIn', args: [email, password] });
    },
    createUserWithEmailAndPassword: async (_auth, email: string, password: string) => {
      calls.push({ type: 'createUser', args: [email, password] });
      return { user: { uid: 'user-123' } } as never;
    },
    sendPasswordResetEmail: async (_auth, email: string) => {
      calls.push({ type: 'resetPassword', args: [email] });
    },
    signOut: async () => {
      calls.push({ type: 'signOut', args: [] });
    },
    ref: (_database, path: string) => {
      calls.push({ type: 'ref', args: [path] });
      return path as never;
    },
    get: async (reference: string) => {
      calls.push({ type: 'get', args: [reference] });
      return {
        val: () => ({ role: 'doctor' })
      } as never;
    },
    set: async (reference: string, value: unknown) => {
      calls.push({ type: 'set', args: [reference, value] });
    }
  };

  return { deps, calls, getAuthCallback: () => authCallback };
}

test('sign-in delegates to Firebase Auth', async () => {
  const { deps, calls } = createFakeDeps();
  const service = createAuthService({} as never, {} as never, deps);

  await service.signIn('doctor@example.com', 'secret');

  assert.deepEqual(calls.find((call) => call.type === 'signIn')?.args, ['doctor@example.com', 'secret']);
});

test('sign-up stores the selected role in Firebase Database', async () => {
  const { deps, calls } = createFakeDeps();
  const service = createAuthService({} as never, {} as never, deps);

  await service.signUp('patient@example.com', 'secret', 'patient');

  assert.deepEqual(calls.find((call) => call.type === 'createUser')?.args, ['patient@example.com', 'secret']);
  assert.deepEqual(calls.find((call) => call.type === 'set')?.args?.[0], 'users/user-123');
  assert.equal((calls.find((call) => call.type === 'set')?.args?.[1] as { role?: string }).role, 'patient');
});

test('observeSession loads the stored user role', async () => {
  const { deps, getAuthCallback } = createFakeDeps();
  const service = createAuthService({} as never, {} as never, deps);
  const sessions: Array<{ user: unknown; role: string | null }> = [];

  service.observeSession((user, role) => {
    sessions.push({ user, role });
  });

  const callback = getAuthCallback();
  assert.ok(callback);

  await callback?.({ uid: 'user-123' });
  // Allow all microtasks and macro-timers to fully resolve
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(sessions.at(-1)?.role, 'doctor');
});

test('reset password and logout use Firebase Auth', async () => {
  const { deps, calls } = createFakeDeps();
  const service = createAuthService({} as never, {} as never, deps);

  await service.resetPassword('someone@example.com');
  await service.logout();

  assert.deepEqual(calls.find((call) => call.type === 'resetPassword')?.args, ['someone@example.com']);
  assert.equal(calls.some((call) => call.type === 'signOut'), true);
});

test('getFriendlyAuthErrorMessage translates Firebase Auth error codes correctly', () => {
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/user-not-found' }), 'No account was found with this email address. Please sign up or check your spelling.');
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/wrong-password' }), 'Incorrect password. Please try again, or click "Forgot password?" to reset it.');
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/invalid-email' }), 'Invalid email address format. Please enter a valid email (e.g., name@example.com).');
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/email-already-in-use' }), 'An account with this email address already exists. Please sign in instead.');
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/weak-password' }), 'Password is too weak. Please choose a stronger password (minimum 6 characters).');
  assert.equal(getFriendlyAuthErrorMessage({ code: 'auth/invalid-credential' }), 'Incorrect email or password. Please verify your credentials and try again.');
  assert.equal(getFriendlyAuthErrorMessage('Some custom message'), 'Some custom message');
});
