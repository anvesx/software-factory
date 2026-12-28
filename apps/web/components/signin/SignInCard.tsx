/** The sign-in card: who you are, why you were turned away, and the ways in. */
'use client';
import { SignOutButton } from '@/components/shell/SignOutButton';
import { useSession } from '@/lib/session';
import { deniedText } from '@/lib/sign-in/denied';

export function SignInCard({ denied }: { denied: string | null }) {
  const { view } = useSession();
  const reason = deniedText(denied);
  return (
    <main className="signin">
      <div className="signin-card">
        <span className="logo lg" aria-hidden="true" />
        <h1>Company OS</h1>
        {reason && <p role="alert">{reason}</p>}
        <SessionState />
        {view?.me && <p>Signed in as {view.me.email}</p>}
        {view && !view.me && !view.waiting && !reason && <p>Sign in with your work account.</p>}
        {view && !view.me && !view.waiting && (
          <button type="button" className="google" onClick={() => location.assign('/auth/start')}>
            <b className="g" aria-hidden="true">
              G
            </b>
            <span>{reason ? 'Use another account' : 'Continue with Google'}</span>
          </button>
        )}
      </div>
    </main>
  );
}

function SessionState() {
  const { view, error, mutate } = useSession();
  return (
    <>
      {!view && !error && <p role="status">Checking your session…</p>}
      {error && (
        <>
          <p role="alert">Company OS is offline.</p>
          <button type="button" className="btn outline block" onClick={() => void mutate()}>
            Retry
          </button>
        </>
      )}
      {view?.waiting && (
        <>
          <p>Waiting for a role: {view.waiting}</p>
          <SignOutButton className="btn outline block" />
        </>
      )}
    </>
  );
}
