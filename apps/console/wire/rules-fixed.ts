import type { Rule } from './words.ts';

/** Demo claims with one honest version, whatever the run. */
export const fixedRules: Rule[] = [
  // Approving the merge happens in the console, not in GitHub.
  [/Review in GitHub/g, 'Approve the merge'],
  [/Review (pull request #.*?) in GitHub/g, (_facts, _all, what = '') => `Approve ${what}`],
  [/for a code owner in GitHub/g, 'for a code owner'],
  [/Held for a code owner in GitHub/g, 'Held for a code owner'],
  [/(Merge gate<\/small><b>)GitHub/g, (_facts, _all, label = '') => `${label}here`],
  [/#not opened/g, 'not opened yet'],

  // The factory does not measure money yet.
  [/>\$\d+\.\d\d of about \$4\.10</g, '>not measured<'],
  [/>\$\d+\.\d\d</g, '>not measured<'],
  [/ · 63% of the monthly cap is used/g, ' · the factory does not measure cost yet'],
  [/\$400 a month/g, 'none set'],
  [/prompts, within the monthly cap/g, 'prompts'],
  [/>63%</g, '>not measured<'],
  [/(Models<\/small><b>)2</g, (_facts, _all, label = '') => `${label}not reported<`],

  // Version 1 ends at the merge. Nothing watches production.
  [/<b>7<\/b><span>days of watching production/g, '<b>Done</b><span>the change is merged'],
  [/<b>7<\/b><span>days of watching · merged/g, '<b>Done</b><span>the change is merged'],
  [/merged · watching for 7 days/g, 'merged'],
  [/watching, day 1 of 7/g, 'merged'],
  [/ is merged\. The factory watches production for 7 days\./g, ' is merged.'],
  [/^7 days$/g, 'after the merge'],

  // Sign-in is the factory's own, and lasts until the browser closes.
  [/Signed in with Google Workspace/g, 'Signed in to the factory'],
  [/Ends in 7 h 42 min, then you sign in again/g, 'Ends when you sign out or close the browser'],
  [/7 h 42 min/g, 'until you sign out'],
  [/(Sign-in<\/small><b>)Google/g, (_facts, _all, label = '') => `${label}the factory`],
  [/<small>Google<\/small>/g, '<small>signed in</small>'],
  [/, from the group [^<]*/g, ', given by the factory'],
  [/from the group [^<]*/g, 'given by the factory'],
  [/<div class="lab">Demo only: view as<\/div><div class="roles">.*?<\/div>/gs, ''],

  [/ of 5<\/span>/g, '</span>'],
  [/Posted on the ticket and added to the trail/g, "Kept in the run's history"],
  [/(Where<\/small><b>)ticket/g, (_facts, _all, label = '') => `${label}run history`],
  [/This stage · lines a minute/g, 'This stage · activity'],
  [
    /Add the factory label to a ticket and its run shows up here/g,
    'Start a ticket and its run shows up here',
  ],
];
