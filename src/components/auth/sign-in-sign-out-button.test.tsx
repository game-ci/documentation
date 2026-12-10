import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SignInSignOutButton from './sign-in-sign-out-button';

const auth = { name: 'test-auth' };
const signInWithPopup = vi.fn<(...args: unknown[]) => Promise<void>>();
const signOut = vi.fn<(...args: unknown[]) => Promise<void>>();
const { popupResolver } = vi.hoisted(() => ({ popupResolver: { name: 'popup-resolver' } }));
let signedInUser: { uid: string } | null = null;
const notifyError = vi.fn<(message: string) => void>();

vi.mock('@site/src/core/hooks/use-notification', () => ({
  useNotification: () => ({ error: notifyError }),
}));

vi.mock('reactfire', () => ({
  useAuth: () => auth,
  useUser: () => ({ data: signedInUser }),
}));

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    readonly providerId = 'google.com';
  }
  return {
    GoogleAuthProvider,
    browserPopupRedirectResolver: popupResolver,
    signInWithPopup: (...args: unknown[]) => signInWithPopup(...args),
    signOut: (...args: unknown[]) => signOut(...args),
  };
});

const never = () => new Promise<void>(() => {});

describe('SignInSignOutButton', () => {
  beforeEach(() => {
    signedInUser = null;
    signInWithPopup.mockReset().mockResolvedValue();
    signOut.mockReset().mockResolvedValue();
    notifyError.mockReset();
  });

  it('offers to sign in with Google when signed out', () => {
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    expect(signInWithPopup).toHaveBeenCalledWith(
      auth,
      expect.objectContaining({ providerId: 'google.com' }),
      popupResolver,
    );
    expect(signOut).not.toHaveBeenCalled();
  });

  it('offers to sign out when signed in', () => {
    signedInUser = { uid: 'admin' };
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith(auth);
    expect(signInWithPopup).not.toHaveBeenCalled();
  });

  it('shows it is busy while a slow sign in is pending', async () => {
    signInWithPopup.mockImplementation(never);
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute('aria-busy', 'true'),
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('reports a failed sign in and becomes available again', async () => {
    signInWithPopup.mockRejectedValue(new Error('popup closed'));
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute('aria-busy', 'false');
    expect(notifyError).toHaveBeenCalledWith('Sign in failed: popup closed');
  });
});
