/** Which folder may import which. Each unit stays free of its neighbours, so it can be copied out. */

const BUILT_ON_TOP = 'connectors|steps|features|services|apps|evals|infra|tools';
/** Tests and the rigs that only tests load may use development tools. */
const TEST_FILE = '([.]test[.]ts$|test-rig/|stand-ins/|rig[.]ts$|fixtures[.]ts$)';
const NOT_TYPES = { dependencyTypesNot: ['type-only'] };

export const forbidden = [
  rule(
    'no-circular',
    'Two files that import each other can only be understood, tested or moved together.',
    {},
    { circular: true, viaOnly: NOT_TYPES },
  ),
  rule(
    'contracts-stand-alone',
    'Everything imports the contracts, so the contracts import nothing.',
    { path: '^contracts/' },
    { path: `^(packages|${BUILT_ON_TOP})/` },
  ),
  rule(
    'packages-stay-low',
    'A package may use contracts and other packages, never the code built on top of it.',
    { path: '^packages/' },
    { path: `^(${BUILT_ON_TOP})/` },
  ),
  standsAlone(
    'connector-stands-alone',
    'connectors/[^/]+/[^/]+',
    'A connector will become its own repository, so it knows only contracts and packages.',
  ),
  standsAlone(
    'step-stands-alone',
    'steps/[^/]+',
    'Each step is its own bot; the runner links them.',
  ),
  standsAlone(
    'feature-stands-alone',
    'features/[^/]+',
    'A service hands a feature its connectors.',
  ),
  rule(
    'imports-resolve',
    'An import that points nowhere fails only when that line runs.',
    {},
    {
      couldNotResolve: true,
    },
  ),
  rule(
    'no-dev-tools-in-production',
    'Production installs leave out devDependencies, so code that needs one would crash there.',
    {
      path: '^(apps/server|connectors|contracts|features|packages|services|steps)/',
      pathNot: TEST_FILE,
    },
    { dependencyTypes: ['npm-dev'], ...NOT_TYPES },
  ),
];

/** A unit may use contracts, packages and its own files. `$1` is the unit the import starts in. */
function standsAlone(name, unit, comment) {
  const others = { path: `^(${BUILT_ON_TOP})/`, pathNot: '^$1/' };
  return rule(name, comment, { path: `^(${unit})/` }, others);
}

function rule(name, comment, from, to) {
  return { name, comment, severity: 'error', from, to };
}
