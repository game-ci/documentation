import { render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SimpleAuthCheck } from './safe-auth-check';

type SigninCheck = {
  status: 'loading' | 'success' | 'error';
  data?: { signedIn: boolean; hasRequiredClaims: boolean };
};

let signinCheck: SigninCheck;
const signinCheckOptions = vi.fn<(options: unknown) => void>();

vi.mock('reactfire', () => ({
  useSigninCheck: (options: unknown) => {
    signinCheckOptions(options);
    return signinCheck;
  },
}));

const renderAdminOnly = () =>
  render(
    <SimpleAuthCheck fallback={<span>visitor</span>} requiredClaims={{ admin: true }}>
      <span>admin tools</span>
    </SimpleAuthCheck>,
  );

describe('SimpleAuthCheck', () => {
  beforeEach(() => {
    signinCheckOptions.mockReset();
  });

  it('shows its children to a signed in user who holds the required claims', () => {
    signinCheck = { status: 'success', data: { signedIn: true, hasRequiredClaims: true } };
    renderAdminOnly();

    expect(screen.getByText('admin tools')).toBeVisible();
    expect(screen.queryByText('visitor')).toBeNull();
    expect(signinCheckOptions).toHaveBeenCalledWith({ requiredClaims: { admin: true } });
  });

  it('shows the fallback to a signed in user without the required claims', () => {
    signinCheck = { status: 'success', data: { signedIn: true, hasRequiredClaims: false } };
    renderAdminOnly();

    expect(screen.getByText('visitor')).toBeVisible();
    expect(screen.queryByText('admin tools')).toBeNull();
  });

  it('shows the fallback to visitors who are signed out', () => {
    signinCheck = { status: 'success', data: { signedIn: false, hasRequiredClaims: false } };
    renderAdminOnly();

    expect(screen.getByText('visitor')).toBeVisible();
  });

  it('shows the fallback while the check is pending or when it fails', () => {
    signinCheck = { status: 'loading' };
    const { unmount } = renderAdminOnly();
    expect(screen.getByText('visitor')).toBeVisible();
    unmount();

    signinCheck = { status: 'error' };
    renderAdminOnly();
    expect(screen.getByText('visitor')).toBeVisible();
  });

  it('only asks for a signed in user when no claims are required', () => {
    signinCheck = { status: 'success', data: { signedIn: true, hasRequiredClaims: true } };
    render(
      <SimpleAuthCheck fallback={<span>visitor</span>}>
        <span>member area</span>
      </SimpleAuthCheck>,
    );

    expect(screen.getByText('member area')).toBeVisible();
    expect(signinCheckOptions).toHaveBeenCalledWith(undefined);
  });
});
