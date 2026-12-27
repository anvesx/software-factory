/** How dependency-cruiser reads this repo. The rules themselves are in import-rules.js. */
import { forbidden } from './import-rules.js';

export default {
  forbidden,
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '^([.]factory|[.]venv-antigravity)/' },
    tsPreCompilationDeps: 'specify',
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['node', 'import', 'types'],
    },
  },
};
