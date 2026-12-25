/** Sign-in for a laptop: pick a listed person. It proves nothing, so it only works on this machine. */
import { type Login, LoginRefused, type Person } from '#contracts/ports/login.ts';

const THIS_MACHINE = ['localhost', '127.0.0.1'];

export function localPerson(options: { people: Person[]; callbackUrl: string }): Login {
  const { people, callbackUrl } = options;
  const host = new URL(callbackUrl).hostname;
  if (!THIS_MACHINE.includes(host)) throw new LoginRefused(`${host} is not this machine`);

  const listed = (email: string | null | undefined): Person => {
    const wanted = email?.toLowerCase();
    const person = people.find((one) => one.email.toLowerCase() === wanted);
    if (!person) throw new LoginRefused(`${email || 'no email'} is not on the list`);
    return person;
  };

  return {
    knownPeople: people.map((person) => person.email),
    startUrl(state, loginHint) {
      const url = new URL(callbackUrl);
      url.searchParams.set('state', state);
      const hint = loginHint ?? '';
      listed(hint);
      url.searchParams.set('email', hint);
      return url.href;
    },
    finish: async (callback) => listed(callback.searchParams.get('email')),
  };
}
