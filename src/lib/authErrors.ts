/**
 * Helper to translate Firebase Auth error codes into patient-friendly, humanized English messages.
 */
export function getFriendlyAuthErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected authentication error occurred.';

  let code = '';

  // Retrieve error code from firebase error structure
  if (typeof error === 'object' && error !== null) {
    if ('code' in error && typeof (error as any).code === 'string') {
      code = (error as any).code;
    } else if ('message' in error && typeof (error as any).message === 'string') {
      // Fallback to substring match on message
      const msg = (error as any).message;
      if (msg.includes('auth/user-not-found')) code = 'auth/user-not-found';
      else if (msg.includes('auth/wrong-password')) code = 'auth/wrong-password';
      else if (msg.includes('auth/invalid-email')) code = 'auth/invalid-email';
      else if (msg.includes('auth/email-already-in-use')) code = 'auth/email-already-in-use';
      else if (msg.includes('auth/weak-password')) code = 'auth/weak-password';
      else if (msg.includes('auth/invalid-credential')) code = 'auth/invalid-credential';
      else if (msg.includes('auth/too-many-requests')) code = 'auth/too-many-requests';
      else if (msg.includes('auth/user-disabled')) code = 'auth/user-disabled';
    }
  }

  switch (code) {
    case 'auth/user-not-found':
      return 'No account was found with this email address. Please sign up or check your spelling.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again, or click "Forgot password?" to reset it.';
    case 'auth/invalid-email':
      return 'Invalid email address format. Please enter a valid email (e.g., name@example.com).';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a stronger password (minimum 6 characters).';
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please verify your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Access has been temporarily disabled. Please try again in a few minutes.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact Nyota Health support for assistance.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is currently disabled. Please contact the administrator.';
    default:
      if (typeof error === 'string') return error;
      if (error instanceof Error) return error.message;
      return 'An unexpected authentication error occurred. Please check your internet connection and try again.';
  }
}
