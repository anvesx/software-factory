/** Sign in with GitHub: a plain link, so the browser follows the 303 itself. */
export function SignIn({ again }: { again?: boolean }) {
  return (
    <div className="chips">
      <a className="btn outline sm" href="/api/connections/github/start">
        {again ? 'Sign in again' : 'Sign in with GitHub'}
      </a>
    </div>
  );
}
