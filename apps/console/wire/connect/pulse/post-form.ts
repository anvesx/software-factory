/** Post a GitHub App manifest as a form. */
import type { AppForm } from '#contracts/api/connections.ts';

export function postForm({ action, manifest }: AppForm): void {
  const form = document.createElement('form');
  form.method = 'post';
  form.action = action;

  const input = document.createElement('input');
  input.name = 'manifest';
  input.type = 'hidden';
  input.value = manifest;

  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
}
