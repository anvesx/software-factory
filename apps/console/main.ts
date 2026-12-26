/** Puts the console on the page with its real views. */
import { decideView } from './decide/decide-view.ts';
import { runView } from './run/run-view.ts';
import { runsView } from './run/runs-view.ts';
import { mountConsole } from './shell/mount.ts';
import { signInView } from './sign-in/sign-in-view.ts';
import { ticketsView } from './tickets/tickets-view.ts';

mountConsole({
  signIn: signInView,
  tickets: ticketsView,
  runs: runsView,
  run: runView,
  decide: decideView,
});
