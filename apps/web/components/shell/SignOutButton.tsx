/** A POST-only logout control shared by the settings menu and sign-in. */
'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { signOut } from '@/lib/session';

export function SignOutButton({ className = 'logout' }: { className?: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const leave = async () => {
    setBusy(true);
    setError('');
    try {
      await signOut();
    } catch {
      setError('Sign out failed. You are still signed in.');
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={leave}>
        <Icon name="logout" size="sm" />
        <span>Log out</span>
      </button>
      {error && (
        <p className="hint" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
