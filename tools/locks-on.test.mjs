// The sign that the locks are on. The app runs a project's locks only in a session with that one repository, and says nothing when it does not.
// So a session is told at every start that they run, and so is a helper inside it. AGENTS.md says what to do without the sign.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIGN = 'The locks are on';
const settings = JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8'));

// What the one sign of this event prints, at every start of its kind.
function given(event) {
  const signs = settings.hooks[event].filter((h) => JSON.stringify(h).includes(SIGN));
  assert.equal(signs.length, 1);
  assert.equal(signs[0].matcher, undefined, 'at every start: a new one, one that goes on, and after a compaction');
  const [hook] = signs[0].hooks;
  assert.equal(hook.type, 'command');
  assert.ok(!hook.async, 'the session waits for it');
  const r = spawnSync(hook.command, { shell: true, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

test('every start of a session gives the sign, and so does every start of a helper', () => {
  assert.ok(!settings.disableAllHooks);
  const said = given('SessionStart');
  assert.ok(said.startsWith(`${SIGN}.`), said);
  // A helper is told only in this form.
  assert.deepEqual(JSON.parse(given('SubagentStart')), { hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext: said } });
});

test('the rulebook waits for the same words, and says what to do without them', () => {
  const rules = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  const everyone = rules.slice(rules.indexOf('## Everyone'), rules.indexOf('## Speaking to the owner'));
  const rule = everyone.split('\n').find((l) => l.includes(`"${SIGN}"`)) ?? '';
  for (const part of ['a repository was added since', 'they are off', 'tell the owner or your coordinator', 'run the set-up now', 'the gate before you finish']) assert.ok(rule.includes(part), part);
  const project = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  for (const command of ['node tools/setup.mjs', 'node tools/gate.mjs']) assert.ok(project.includes(command), command);
});
