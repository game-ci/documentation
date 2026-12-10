import React from 'react';
import { useSigninCheck } from 'reactfire';

interface Props {
  fallback: React.ReactNode;
  children: React.ReactNode;
  requiredClaims?: Record<string, unknown>;
}

/** Shows its children to signed in users holding the required claims, the fallback to everyone else. */
export function SimpleAuthCheck({ fallback, children, requiredClaims }: Props) {
  const { status, data } = useSigninCheck(requiredClaims ? { requiredClaims } : undefined);
  const allowed = status === 'success' && data.signedIn && data.hasRequiredClaims;

  return <>{allowed ? children : fallback}</>;
}
