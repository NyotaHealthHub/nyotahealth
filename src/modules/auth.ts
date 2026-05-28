import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  type User
} from 'firebase/auth';

import type { FirebaseClient } from '../services/firebase.js';
import { ref, set, get, DataSnapshot } from 'firebase/database';

const SELECTORS = Object.freeze({
  form: '[data-auth-form]',
  tenantId: '[data-tenant-id]',
  email: '[data-auth-email]',
  password: '[data-auth-password]',
  confirmPassword: '[data-auth-confirm-password]',
  signIn: '[data-auth-signin]',
  signUp: '[data-auth-signup]',
  resetPassword: '[data-auth-reset-password]',
  signOut: '[data-auth-signout]',
  status: '[data-auth-status]',
  currentUser: '[data-auth-current-user]',
  userRole: '[data-auth-role]'
} as const);

type AuthAction = 'signin' | 'signup' | 'resetPassword';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Authentication failed. Check the tenant ID, email, and password.';
}

function setTextContent(target: Element | null, text: string): void {
  if (target) {
    target.textContent = text;
  }
}

export function setupTenantAuthPanel(client: FirebaseClient, root: ParentNode = document): () => void {
  const form = root.querySelector<HTMLFormElement>(SELECTORS.form);
  const tenantIdInput = root.querySelector<HTMLInputElement>(SELECTORS.tenantId);
  const emailInput = root.querySelector<HTMLInputElement>(SELECTORS.email);
  const passwordInput = root.querySelector<HTMLInputElement>(SELECTORS.password);
  const confirmPasswordInput = root.querySelector<HTMLInputElement>(SELECTORS.confirmPassword);
  const signInButton = root.querySelector<HTMLButtonElement>(SELECTORS.signIn);
  const signUpButton = root.querySelector<HTMLButtonElement>(SELECTORS.signUp);
  const resetPasswordButton = root.querySelector<HTMLButtonElement>(SELECTORS.resetPassword);
  const signOutButton = root.querySelector<HTMLButtonElement>(SELECTORS.signOut);
  const status = root.querySelector<HTMLElement>(SELECTORS.status);
  const currentUser = root.querySelector<HTMLElement>(SELECTORS.currentUser);
  const userRoleSelect = root.querySelector<HTMLSelectElement>(SELECTORS.userRole);

  if (
    !form ||
    !tenantIdInput ||
    !emailInput ||
    !passwordInput ||
    !signInButton ||
    !signUpButton ||
    !signOutButton ||
    !status ||
    !currentUser ||
    !userRoleSelect
  ) {
    return () => {};
  }

  const auth = client.auth;
  let opener: HTMLElement | null = null;

  const setStatus = (message: string, tone: 'info' | 'success' | 'error' = 'info'): void => {
    status.dataset.tone = tone;
    status.textContent = message;
  };

  const applyTenantId = (): void => {
    const tenantId = tenantIdInput.value.trim();
    auth.tenantId = tenantId ? tenantId : null;
  };

  const renderSession = (user: User | null): void => {
    if (user) {
      const tenantId = auth.tenantId ?? 'default';
      setTextContent(currentUser, `${user.email ?? 'Signed in user'} · tenant ${tenantId}`);
      signOutButton.disabled = false;
      setStatus(`Signed in as ${user.email ?? 'the current user'}.`, 'success');

      // Fetch user role from database and update dashboard (only on index.html)
      if (window.location.pathname === '/' || window.location.pathname.endsWith('index.html')) {
        // Fetch user role from database and update dashboard (only on index.html)
        if (window.location.pathname === '/' || window.location.pathname.endsWith('index.html')) {
          const userId = user.uid;
          const userRef = ref(client.database, `users/${userId}`);
          get(userRef).then((snapshot: DataSnapshot) => {
            const data = snapshot.val();
            const role = data?.role ?? 'User';
            const roleElement = document.getElementById('user-role');
            if (roleElement) {
              roleElement.textContent = `Role: ${role.charAt(0).toUpperCase() + role.slice(1)}`;
            }
          }).catch((error: Error) => {
            console.error('Error fetching user role:', error);
          });
        }
      }

      // Show dashboard, hide marketing content
      document.body.classList.add('authenticated');
      document.body.classList.remove('not-authenticated');
    } else {
      setTextContent(currentUser, 'Not signed in');
      signOutButton.disabled = true;

      // Clear role element if exists
      const roleElement = document.getElementById('user-role');
      if (roleElement) {
        roleElement.textContent = '';
      }

      // Show marketing content, hide dashboard
      document.body.classList.add('not-authenticated');
      document.body.classList.remove('authenticated');
    }
  };

  const runAuthAction = async (action: AuthAction): Promise<void> => {
    try {
      applyTenantId();

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (!email || !password) {
        throw new Error('Enter both an email address and password.');
      }

      if (action === 'signin') {
        setStatus('Signing in...', 'info');
        await signInWithEmailAndPassword(auth, email, password);
      } else if (action === 'signup') {
        const confirmPassword = confirmPasswordInput?.value ?? '';
        const role = userRoleSelect?.value ?? '';

        if (!email || !password || !confirmPassword) {
          throw new Error('Please fill in all required fields.');
        }

        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }

        if (!role) {
          throw new Error('Please select your role (Doctor, Patient, or Hospital Admin).');
        }

        setStatus('Creating account...', 'info');
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Store user role in Firebase Realtime Database or as custom claim
        // For simplicity, we'll store in Realtime Database under users/{uid}
        const userRef = ref(client.database, `users/${userCredential.user.uid}`);
        await set(userRef, {
          email: email,
          role: role,
          createdAt: new Date().toISOString(),
          tenantId: auth.tenantId ?? 'default'
        });
        
        passwordInput.value = '';
        if (confirmPasswordInput) confirmPasswordInput.value = '';
        if (userRoleSelect) userRoleSelect.selectedIndex = 0;
      } else if (action === 'resetPassword') {
        setStatus('Sending password reset email...', 'info');
        await sendPasswordResetEmail(auth, email);
        setStatus('Password reset email sent. Please check your inbox.', 'success');
      }
    } catch (error) {
      setStatus(getErrorMessage(error), 'error');
    }
  };

  const handleSignIn = (): void => {
    void runAuthAction('signin');
  };

  const handleSignUp = (): void => {
    void runAuthAction('signup');
  };

  const handleSignOut = (): void => {
    void signOut(auth)
      .then(() => {
        setStatus('Signed out.', 'success');
        // Redirect to signin page after logout
        if (window.location.pathname === 'index.html') {
          window.location.href = 'signin.html';
        }
      })
      .catch((error: unknown) => {
        setStatus(getErrorMessage(error), 'error');
      });
  };

  const handleResetPassword = (): void => {
    void runAuthAction('resetPassword');
  };

  const handleAuthState = onAuthStateChanged(auth, (user) => {
    renderSession(user);
  });

  void setPersistence(auth, browserLocalPersistence).catch((error: unknown) => {
    setStatus(getErrorMessage(error), 'error');
  });

  signInButton.addEventListener('click', handleSignIn);
  signUpButton.addEventListener('click', handleSignUp);
  signOutButton.addEventListener('click', handleSignOut);
  if (resetPasswordButton) {
    resetPasswordButton.addEventListener('click', handleResetPassword);
  }

  renderSession(auth.currentUser);
  setStatus('Use a tenant ID to scope the login to the correct Firebase tenant.', 'info');

  return () => {
    handleAuthState();
    signInButton.removeEventListener('click', handleSignIn);
    signUpButton.removeEventListener('click', handleSignUp);
    signOutButton.removeEventListener('click', handleSignOut);
    if (resetPasswordButton) {
      resetPasswordButton.removeEventListener('click', handleResetPassword);
    }
  };
}
