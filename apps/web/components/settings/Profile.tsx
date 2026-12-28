/** Session-derived profile facts with loading and retry states. */
'use client';
import { Avatar } from '@/components/ui/Avatar';
import { useSession } from '@/lib/session';

export function Profile() {
  const { view, error, mutate } = useSession();
  const me = view?.me;
  if (error)
    return (
      <>
        <p className="error-note" role="alert">
          Unable to load your profile.
        </p>
        <div className="chips">
          <button type="button" className="btn outline sm" onClick={() => void mutate()}>
            Retry
          </button>
        </div>
      </>
    );
  if (!view || !me)
    return (
      <p className="hint" role="status">
        Loading your profile…
      </p>
    );
  return (
    <>
      <h1>Profile</h1>
      <div className="who">
        <Avatar name={me.name} />
        <div>
          <b>{me.name}</b>
          {me.name !== me.email && <small>{me.email}</small>}
        </div>
      </div>
      <dl className="facts big">
        <dt>Signed in with</dt>
        <dd>{view.signInAs.length ? 'Local test account' : 'Google'}</dd>
        <dt>Role</dt>
        <dd>{me.role}</dd>
      </dl>
      <p className="hint">An admin changes your name and role.</p>
    </>
  );
}
