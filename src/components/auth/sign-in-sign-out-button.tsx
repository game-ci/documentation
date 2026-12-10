import React, { useState } from 'react';
import { AiOutlineClose, AiTwotoneLock } from 'react-icons/ai';
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { useAuth, useUser } from 'reactfire';
import { useNotification } from '@site/src/core/hooks/use-notification';
import Spinner from '@site/src/components/molecules/spinner';

const busyIndicatorDelayMs = 100;

const SignInSignOutButton = () => {
  const [isBusy, setIsBusy] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const auth = useAuth();
  const { data: user } = useUser();
  const notify = useNotification();

  const isSignedIn = Boolean(user);
  const label = isSignedIn ? 'Sign out' : 'Sign in';

  const run = async (action: () => Promise<unknown>) => {
    const showBusy = setTimeout(() => setIsBusy(true), busyIndicatorDelayMs);
    try {
      await action();
    } catch (error) {
      notify.error(`${label} failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      clearTimeout(showBusy);
      setIsBusy(false);
    }
  };

  const onClick = () =>
    run(() =>
      isSignedIn
        ? signOut(auth)
        : signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver),
    );

  const icon = (() => {
    if (isBusy) return <Spinner type="spin" />;
    if (!isSignedIn) return <AiTwotoneLock aria-hidden />;
    return isHovered ? (
      <AiOutlineClose aria-hidden color="#ff4d4f" />
    ) : (
      <AiTwotoneLock aria-hidden color="#52c41a" />
    );
  })();

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={isBusy}
      disabled={isBusy}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        padding: '4px 12px',
        border: '1px solid #ccc',
        borderRadius: 4,
        cursor: isBusy ? 'wait' : 'pointer',
        background: 'transparent',
        color: 'inherit',
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: '0.85em',
        minHeight: 32,
      }}
    >
      {icon}
    </button>
  );
};

export default SignInSignOutButton;
