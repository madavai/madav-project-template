// The sign that the locks are on. The app runs a project's locks only in a session with that one repository, and says nothing when it does not.
// So a session is told at every start that they run, and AGENTS.md says what to do when it was not told.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIGN = 'The locks are on';

test('every start of a session gives the sign, in the words the rulebook waits for', () => {
  const { hooks } = JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8'));
  const signs = hooks.SessionStart.filter((h) => JSON.stringify(h).includes(SIGN));
  assert.equal(signs.length, 1);
  assert.equal(signs[0].matcher, undefined, 'at every start: a new one, one that goes on, and after a compaction');
  const r = spawnSync(signs[0].hooks[0].command, { shell: true, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.startsWith(`${SIGN}.`), r.stdout);
  const rules = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.ok(rules.slice(rules.indexOf('## Everyone'), rules.indexOf('## Speaking to the owner')).includes(`"${SIGN}"`));
});
