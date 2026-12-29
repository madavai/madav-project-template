// The onboarding kit says what is true: what it names is here, and it writes no colour of its own.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kit = fs.readFileSync(path.join(root, 'docs/onboarding-kit.html'), 'utf8').split('There is nothing to edit below this line')[0];
// What a project makes only later, or what the kit's example names.
const LATER = ['docs/briefs/', 'docs/history/', 'docs/adr/', 'docs/reference/', 'docs/reference/<subject>.md', '.claude/rules/<subject>.md', 'design/house-theme/', 'docs/status-<build>.md', 'docs/plan/<step>.md', 'docs/plan/012-dark-mode.md', 'docs/briefs/<step>.md', 'docs/briefs/012-dark-mode.md'];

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
// "The folders in one look" is the template itself, down to the last file: nothing in the picture is gone, and nothing of the template is missing.
test('the picture of the folders is complete and true', () => {
  const look = kit.slice(kit.indexOf('id="look"'), kit.indexOf('<!-- Size -->'));
  const shown = new Set([...look.matchAll(/data-at="([^"]+)"/g)].map((m) => m[1]));
  const own = /^(\.git|node_modules|\.claude\/(worktrees|settings\.local\.json)|\.env|docs\/readme\/)/;   // git's own, a computer's own, and the pictures behind README.md
  const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  const real = walk('').filter((f) => !own.test(f) || /^\.git(ignore|attributes|hub\/)/.test(f));
  assert.ok(real.length > 70);
  for (const f of real) assert.ok(shown.has(f), `${f} is not in the picture`);
  for (const f of shown) assert.ok(fs.existsSync(path.join(root, f)), `${f} is in the picture, and not in the template`);
  assert.ok(look.includes(`step-by-step procedures, ${real.filter((f) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(f)).length} of them`));
  assert.ok(look.includes(`ready-made roles, ${real.filter((f) => f.startsWith('.claude/agents/')).length} of them`));
});
// One name for one thing: a name that was replaced is nowhere left, but in the procedure that brings older projects in step.
test('no older name is left in the template', () => {
  const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (/^(\.git|node_modules)$/.test(e.name) ? [] : e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  const left = walk('').filter((f) => /\.(md|mjs|html|yml|json)$/.test(f) && !['.claude/skills/update-rules/SKILL.md', 'tools/onboarding-kit.test.mjs'].includes(f));
  assert.deepEqual(left.filter((f) => /docs\/product\.md|requirements\.md|docs\/requirements|cards\.mjs|\b[Cc]ards? \d|\bcard of the/.test(fs.readFileSync(path.join(root, f), 'utf8'))), []);
});

test('the template\'s own blueprint is the empty form: six chapters with their guide, and not one answer', async () => {
  const { gather, reportProblems } = await import('./report.mjs');
  const text = fs.readFileSync(path.join(root, 'docs/blueprint.md'), 'utf8'), d = gather(root);
  assert.deepEqual(reportProblems(root), []);
  assert.deepEqual(d.guide.map((g) => g.length), [3, 3, 3, 3, 3, 3]);
  assert.deepEqual([d.what, d.finish, d.without, d.parts, d.always, d.steps, d.decisions], ['', [], [], '', [], [], []], 'the template stays blank');
  assert.equal(text.match(/^\(not answered yet\)$/gm)?.length, 5, 'every place for an answer says so');
});

test('a stage of this version is never told to be for Later', () => {
  const said = fs.readFileSync(path.join(root, '.claude/skills/make-blueprint/SKILL.md'), 'utf8');
  assert.match(said, /every other stage of this version get `- When: Next`\. Later is only for what this version leaves out/);
});

test('a long check is GitHub\'s, and every procedure that names checks says so', () => {
  const skill = (s) => fs.readFileSync(path.join(root, '.claude/skills', s, 'SKILL.md'), 'utf8');
  const rule = skill('check-step').split('## A check that takes longer than about ten minutes')[1] ?? '';
  for (const part of ['It runs on GitHub, never in a session.', 'did not run exactly once', 'reads while GitHub runs', 'Never propose to make a repository public for this.']) assert.ok(rule.includes(part), part);
  for (const s of ['write-brief', 'full-walk']) assert.ok(skill(s).includes('(the skill `check-step`, last part)'), s);
});
