/** Joins private folders, thread chat and batched plan comments to this machine. */

import { rules } from '#connectors/text-filter/local-rules/rules.ts';
import type { Run } from '#contracts/handoff/run.ts';
import { can } from '#features/access/access.ts';
import { chatRoutes, chatSendRoutes } from '#features/chat/routes.ts';
import type { SteerNote } from '#features/chat/send.ts';
import { answer } from '#features/needs-you/decisions.ts';
import { planSendRoutes } from '#features/plan-send/routes.ts';
import { findOpenPlan, findPlan, remarksOn } from '#features/plan-talk/open-plan.ts';
import { addComment, addQuestion } from '#features/plan-talk/remarks.ts';
import { addSteerNote } from '#features/steer/note.ts';
import { threadRoutes } from '#features/threads/routes.ts';
import { planHash } from '#packages/fingerprint/hashes.ts';
import { newSecret } from '../server/stores.ts';
import type { Parts } from '../worlds/parts.ts';
import { githubName } from '../worlds/self-repo.ts';
import { postBatch } from './posts.ts';
import { titleOf } from './title-of.ts';

export function threadWiring(parts: Parts) {
  const { stores, store, customerId, now } = parts;
  const shared = { folders: stores.folders, store, customerId, allows: can };
  const chat = { ...shared, messages: stores.messages };
  const titles = { titleOf: (run: Run) => titleOf(parts, run), repoLabel: repoLabel(parts) };
  return [
    ...threadRoutes({ ...shared, ...titles, newId: newSecret, now }),
    ...chatRoutes({ ...chat, planHash, remarksOn }),
    ...chatSendRoutes({ ...chat, ...chatActions(parts), newId: newSecret, now }),
    ...planSendRoutes({
      findPlan: (id) => findPlan(parts, id),
      addComment,
      addQuestion,
      newId: newSecret,
      post: postBatch(parts),
    }),
  ];
}

function repoLabel({ settings }: Parts) {
  const { repo, sourceDir } = settings;
  const own = githubName(sourceDir, repo.name);
  return (name: string) => (name === repo.name ? own : name);
}

/** What a chat message does to its run, by the composer's mode. */
function chatActions({ store, signer, customerId }: Parts) {
  return {
    rejectsSecret: (text: string) => rules.some((rule) => rule.secret && rule.pattern.test(text)),
    async steer(run: Run, { text, author, id, at }: SteerNote) {
      await addSteerNote(store, run, { value: text, author, id, now: at });
    },
    async answer(run: Run, text: string, email: string) {
      const evidence = store.evidence(run);
      await answer({ store, signer }, { run, evidence, email, value: null, text });
    },
    async question(runId: string, hash: string | undefined, text: string, author: string) {
      const plan = await findOpenPlan({ store, customerId }, runId, hash);
      await addQuestion(plan, author, { text });
    },
  };
}
