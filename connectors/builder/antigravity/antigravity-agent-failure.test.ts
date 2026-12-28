/** What the editing agent asks of the sandbox, and how it reports a worker that fails. */
import { testWorkerFailures } from '#packages/test-kit/worker-failures-rig.ts';
import { agentWith, good, task } from './antigravity-rig.ts';

testWorkerFailures({ good, task, agentWith, ownFoldersFrom: 1 });
