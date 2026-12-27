/** Mutation tests: Stryker breaks the code on purpose and expects a test to fail.
 * `MUTATE=steps/12-open-pr pnpm mutate` checks one folder against the tests in that folder. */
const folder = process.env.MUTATE ?? 'tools/gates';

export default {
  testRunner: 'tap',
  plugins: ['@stryker-mutator/tap-runner'],
  tap: {
    testFiles: [`${folder}/**/!(*.machine).test.ts`],
    nodeArgs: ['--test-reporter=tap'],
    forceBail: true,
  },
  mutate: [`${folder}/**/*.ts`, '!**/*.test.ts', '!**/*rig.ts', '!**/fixtures.ts'],
  coverageAnalysis: 'perTest',
  // Some files must stay byte for byte, and Stryker would add a line to its copies.
  disableTypeChecks: false,
  reporters: ['clear-text'],
  concurrency: 4,
  tempDirName: '.factory/stryker',
  ignorePatterns: ['.factory', 'infra'],
  thresholds: { high: 90, low: 80, break: 80 },
};
