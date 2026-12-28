/** Who gets the Usage page: an admin, and nobody else. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { usagePage } from './page.ts';

const MENU = '<span></span><i class="sep"></i><i class="sep"></i>';

test('an admin has the page and one menu entry, before the first line', () => {
  const page = usagePage('admin');
  assert.ok(page.wire.app.routes.usage);
  const menu = page.menu(MENU);
  assert.equal(menu.match(/data-do="nav:usage"/g)?.length, 1);
  assert.ok(menu.indexOf('nav:usage') < menu.indexOf('<i class="sep">'));
});

test('an admin who opens the address goes there', () => {
  const page = usagePage('admin', '#/usage');
  assert.equal(page.S.route, 'usage');
  assert.ok(page.menu(MENU).includes('aria-current="page"'));
});

test('everyone else has no page, no entry, and is refused at the address', () => {
  for (const role of ['viewer', 'requester', 'approver', 'owner'] as const) {
    const page = usagePage(role, '#/usage');
    assert.equal(page.wire.app.routes.usage, undefined);
    assert.equal(page.menu(MENU), MENU);
    assert.equal(page.S.route, 'live');
    assert.deepEqual(page.toasts, ['Only an admin can see usage.']);
    page.goTo('#/usage');
    assert.equal(page.toasts.length, 2);
    page.goTo('#/access');
    assert.equal(page.toasts.length, 2);
    assert.equal(page.asked.length, 0);
  }
});
