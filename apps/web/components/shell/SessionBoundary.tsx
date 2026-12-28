/** Stops protected UI until the backend confirms a signed-in person. */
'use client';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useSession } from '@/lib/session';
import { forgetPath, leaveToSignIn, pendingPath } from '@/lib/sign-in/return-path';

export function SessionBoundary({ children }: { children: ReactNode }) {
  const { view, error } = useSession();
  useEffect(() => {
    if (view?.me === null && !view.waiting) leaveToSignIn();
  }, [view]);
  const returning = useReturn(Boolean(view?.me));
  if ((!view && !error) || returning) return <Notice text="Loading…" />;
  if (error) return <Notice text="Unable to reach Company OS." alert />;
  if (!view?.me) return <Notice text="Waiting for a role." />;
  return children;
}

/** Signing in always ends on the first page. True while the person is taken back to theirs. */
function useReturn(signedIn: boolean): boolean {
  const router = useRouter();
  const landed = usePathname() === '/' && signedIn;
  useEffect(() => {
    const path = landed ? pendingPath() : null;
    if (path) router.replace(path);
    else if (signedIn) forgetPath();
  }, [signedIn, landed, router]);
  return landed && pendingPath() !== null;
}

function Notice({ text, alert }: { text: string; alert?: boolean }) {
  return (
    <main className="signin">
      <div className="signin-card">
        <span className="logo lg" aria-hidden="true" />
        <p role={alert ? 'alert' : 'status'}>{text}</p>
      </div>
    </main>
  );
}
