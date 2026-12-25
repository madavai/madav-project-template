// The onboarding kit says what is true: what it names is here, and it writes no colour of its own.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kit = fs.readFileSync(path.join(root, 'docs/onboarding-kit.html'), 'utf8').split('There is nothing to edit below this line')[0];
// What a project makes only later, or what the kit's example names.
const LATER = ['docs/briefs/', 'docs/history/', 'docs/adr/', 'docs/reference/', 'docs/reference/<subject>.md', '.claude/rules/<subject>.md', 'design/house-theme/', 'docs/status-<build>.md', 'docs/requirements/<card>.md', 'docs/requirements/012-dark-mode.md', 'docs/briefs/<step>.md', 'docs/briefs/dark-mode.md'];

test('every place the kit names is in the template', () => {
  const named = new Set(kit.match(/(?<![\w/.-])(?:docs|tools|\.claude|\.github|design)\/(?:[\w./-]|<\w+>)*|\b(?:AGENTS|CLAUDE)\.md\b/g));
  assert.ok(named.size > 15);
  for (const at of named) {
    const n = at.replace(/\.$/, '');
    if (!LATER.includes(n) && !n.includes('<name>')) assert.ok(fs.existsSync(path.join(root, n)), n);
  }
});
test('every procedure and role the kit names is there', () => {
  for (const s of ['check-step', 'write-brief', 'merge-and-report', 'handoff']) {
    assert.ok(kit.includes(s), s);
    assert.ok(fs.existsSync(path.join(root, '.claude/skills', s, 'SKILL.md')), s);
  }
  const rules = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  for (const r of ['Direct session', 'Coordinator', 'Worker', 'Reviewer', 'Capture session', 'Walkthrough session']) {
    assert.ok(rules.includes(`## ${r}`) && kit.includes(`'${r}'`), r);
  }
});
test("every colour is a value of the House theme", () => {
  const own = kit.slice(kit.indexOf(':root { --text-zoom'));
  assert.deepEqual(own.match(/(?<![&\w"'`(])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b(?=[;\s,)])|\b(?:rgba?|hsla?)\(/gi) ?? [], []);
});
