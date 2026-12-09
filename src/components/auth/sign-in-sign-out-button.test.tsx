import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SignInSignOutButton from './sign-in-sign-out-button';

const auth = {
  signInWithPopup: vi.fn<(provider: unknown) => Promise<void>>(),
  signOut: vi.fn<() => Promise<void>>(),
};
let signedInUser: { uid: string } | null = null;
const notifyError = vi.fn<(message: string) => void>();

vi.mock('@site/src/core/hooks/use-notification', () => ({
  useNotification: () => ({ error: notifyError }),
}));

vi.mock('reactfire', () => ({
  useAuth: () => auth,
  useUser: () => ({ data: signedInUser }),
}));

vi.mock('firebase/app', () => {
  class GoogleAuthProvider {
    readonly providerId = 'google.com';
  }
  return { default: { auth: { GoogleAuthProvider } } };
});

const never = () => new Promise<void>(() => {});

describe('SignInSignOutButton', () => {
  beforeEach(() => {
    signedInUser = null;
    auth.signInWithPopup.mockReset().mockResolvedValue();
    auth.signOut.mockReset().mockResolvedValue();
    notifyError.mockReset();
  });

  it('offers to sign in with Google when signed out', () => {
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(auth.signInWithPopup).toHaveBeenCalledTimes(1);
    expect(auth.signInWithPopup).toHaveBeenCalledWith(
      expect.objectContaining({ providerId: 'google.com' }),
    );
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('offers to sign out when signed in', () => {
    signedInUser = { uid: 'admin' };
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(auth.signInWithPopup).not.toHaveBeenCalled();
  });

  it('shows it is busy while a slow sign in is pending', async () => {
    auth.signInWithPopup.mockImplementation(never);
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute('aria-busy', 'true'),
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('reports a failed sign in and becomes available again', async () => {
    auth.signInWithPopup.mockRejectedValue(new Error('popup closed'));
    render(<SignInSignOutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveAttribute('aria-busy', 'false');
    expect(notifyError).toHaveBeenCalledWith('Sign in failed: popup closed');
  });
});
