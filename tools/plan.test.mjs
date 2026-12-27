// The plan: the tool run as a session runs it, and the check that the shape check calls.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { named, stepProblems } from './plan.mjs';

const TOOL = path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan.mjs');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
const full = (n, title, more = '') => `# ${n}. ${title}

- State: Wish
- When: Now
${more}
## What we agreed

${title}.

## Why you want it

It is needed.

## Good looks like

I press it and see it.

## Ifs and buts

None.

## Not included

---

## How we got there

### You asked

- 24 December 2026: "${title}, please."

### Agent understood

${title}.

### Options and advice

None.

### Turned down, and why

None.

### Still open

None.

## Reference

## Tried
`;
const agreed = (text, state = 'Ready') => text.replace('State: Wish', `State: ${state}\n- Agreed: 24 December 2026, "Yes, start building"`);

function project(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
  made.push(root);
  fs.mkdirSync(path.join(root, 'tools'));
  fs.copyFileSync(TOOL, path.join(root, 'tools', 'plan.mjs'));
  fs.mkdirSync(path.join(root, 'docs', 'plan'), { recursive: true });
  const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
  Object.entries(files).forEach(([f, t]) => put(`docs/plan/${f}`, t));
  return { root, put, run: (...a) => spawnSync(process.execPath, [path.join(root, 'tools', 'plan.mjs'), ...a], { encoding: 'utf8' }) };
}
const two = { '001-login-page.md': full(1, 'Login page'), '002-dark-mode.md': full(2, 'Dark mode', '- Stage: 2. Look\n') };

test('good steps pass', () => {
  assert.deepEqual(stepProblems(project(two).root, ['docs/plan/001-login-page.md']), []);
});
test('each fault alone is named', () => {
  const step = (a, b) => ({ ...two, '001-login-page.md': two['001-login-page.md'].replace(a, b) });
  for (const [files, words] of [
    [{ ...two, '003-dark-mode-again.md': full(3, 'Dark  Mode!') }, /title "dark mode" is 002-dark-mode\.md's already/],
    [{ ...two, '002-other.md': full(2, 'Other') }, /number 2 is/],
    [{ ...two, 'shot.png': 'x' }, /only steps stand here/],
    [step('# 1.', '# 9.'), /first line must be/],
    [step('State: Wish', 'State: Maybe'), /State: " is one of/],
    [step('When: Now', 'When: Soon'), /When: " is one of/],
    [step('- When: Now', '- When: Now\n- Group: Look'), /"- Group: " is "- Stage: " now/],
    [step('- When: Now', '- When: Now\n- Stage: Look'), /its number and its name/],
    [{ ...two, '003-x.md': full(3, 'X', '- Stage: 2. Paper\n') }, /stage 2 is "Look" on step 2\. One number, one stage/],
    [step('- When: Now', '- When: Now\n- Waits for: 9'), /waits for step 9, and that is no other step/],
    [step('## Ifs and buts', '## Else'), /is missing "## Ifs and buts"/],
    [step('- 24 December 2026: "Login page, please."', '(his words)'), /nothing stands under "### You asked"/],
    [step('### Turned down, and why', '### Else'), /is missing "### Turned down, and why"/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'].replace('I press it and see it.', '')) }, /"## Good looks like", and a step that is Ready/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'].replace('It is needed.', '')) }, /"## Why you want it", and a step that is Ready/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md']).replace('### Still open\n\nNone.', '### Still open\n\n- With a password?') }, /a question is still open/],
    [step('State: Wish', 'State: Ready'), /nothing is agreed until the owner/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'], 'Done') }, /"## Tried", and a step that is Done/],
  ]) {
    const out = stepProblems(project(files).root, []);
    assert.equal(out.length, 1, out.join('\n'));
    assert.match(out[0], words);
  }
});
test('a wish may still have open questions and nothing agreed; a ready step passes once all is there', () => {
  const wish = two['001-login-page.md'].replace('Login page.\n\n## Why', '\n\n## Why').replace('### Still open\n\nNone.', '### Still open\n\n- With a password?');
  assert.deepEqual(stepProblems(project({ '001-login-page.md': wish }).root, []), []);
  assert.deepEqual(stepProblems(project({ '001-login-page.md': agreed(two['001-login-page.md']) }).root, []), []);
});
test('the plan is shown stage by stage, in the order of the stages, then of the steps', () => {
  const p = project({ ...two, '003-search.md': full(3, 'Search', '- Stage: 2. Look\n'), '010-print.md': full(10, 'Print', '- Stage: 1. Paper\n') });
  assert.equal(p.run().stdout, 'Stage 1: Paper\n   Step 10: Print: Wish, Now\n\nStage 2: Look\n   Step 2: Dark mode: Wish, Now\n   Step 3: Search: Wish, Now\n\nWithout a stage\n   Step 1: Login page: Wish, Now\n');
  assert.equal(project().run().stdout, 'The plan is still empty.\n');
});
test("approved is the owner's word alone", () => {
  const step = agreed(full(1, 'Login page'), 'Approved').replace('## Tried\n', '## Tried\n\nThe reviewer, 25 December 2026.\n');
  assert.match(stepProblems(project({ '001-a.md': step }).root, [])[0], /owner's word alone/);
  assert.deepEqual(stepProblems(project({ '001-a.md': step.replace('- When', '- Approved: 25 December 2026, "It is good"\n- When') }).root, []), []);
});
test('whose turn it is: the plan\'s order, without what waits for another step', () => {
  const ready = (n, stage, more = '', state = 'Ready') => agreed(full(n, `Thing ${n}`, `- Stage: ${stage}\n${more}`), state);
  const p = project({ '001-a.md': ready(1, '2. B'), '002-b.md': ready(2, '1. A', '- Waits for: 3\n'), '003-c.md': ready(3, '1. A'), '004-d.md': ready(4, '1. A', '', 'Building') });
  assert.equal(p.run('--next').stdout, 'Being built: step 4, Thing 4\nNext: step 3, Thing 3  docs/plan/003-c.md\nThen: step 1, Thing 1  docs/plan/001-a.md\nWaits: step 2, for step 3\n');
  assert.match(project({ '002-b.md': ready(2, '1. A', '- Waits for: 3\n', 'Building'), '003-c.md': ready(3, '1. A') }).run('--next').stdout, /^Being built: step 2/);
  assert.match(stepProblems(project({ '002-b.md': ready(2, '1. A', '- Waits for: 3\n', 'Building'), '003-c.md': ready(3, '1. A') }).root, [])[0], /is being built, and waits for step 3/);
});
test('a step that is done and goes back to be mended stops nobody who builds on it', () => {
  const ready = (n, state, more = '') => agreed(full(n, `Thing ${n}`, more), state);
  assert.deepEqual(stepProblems(project({ '001-a.md': ready(1, 'Building'), '002-b.md': ready(2, 'Building', '- Waits for: 1\n') }).root, []), []);
});
test('what is agreed gets its time: Ready is never for Later, and what is for Next is said', () => {
  const at = (n, when) => agreed(full(n, `Thing ${n}`)).replace('- When: Now', `- When: ${when}`);
  assert.match(stepProblems(project({ '001-a.md': at(1, 'Later') }).root, [])[0], /is Ready and for Later/);
  assert.match(project({ '001-a.md': at(1, 'Next') }).run('--next').stdout, /^Ready, and for Next: step 1\./);
});
test('a number that is not in the plan, or of somebody\'s own making, is refused', () => {
  const p = project(two);
  const says = (f, text) => { p.put(f, text); const out = stepProblems(p.root, [f]); fs.rmSync(path.join(p.root, f)); return out.join('\n'); };
  p.put('docs/decisions.md', '1. 3 March 2026: blue.\n');
  assert.equal(says('docs/status.md', 'Step 1 is in, steps 1 and 2 go on, by decision 1. He said "step 9". See `step 8`.\n'), '');
  assert.match(says('docs/status.md', 'Steps 1, 2 and 7 are in.\n'), /names step 7, and there is none/);
  assert.match(says('docs/status-shop.md', 'By decision 4.\n'), /names decision 4, and there is none/);
  for (const own of ['Step S4', 'step s4', 'step 4a', 'step #7', 'step-9', 'step 2.1', 'steps A-12']) assert.match(says('docs/status.md', `Now ${own} is in.\n`), new RegExp(`"${own}" is a number of its own making`), own);
  assert.equal(says('docs/status.md', 'Step 1, 27 December 2026: by decision 1, 25 December. Step 2, 3 commits, on claude/step-2-dark-mode. A step-by-step list.\n'), '');
  assert.equal(says('docs/briefs/002-dark-mode.md', 'Step 2: Dark mode\n'), '');
  assert.match(says('docs/briefs/dark-mode.md', 'Step 2: Dark mode\n'), /a brief has the name of its step/);
});
test('what the status says is running is what the plan says is being built', () => {
  const p = project({ '001-a.md': agreed(full(1, 'A'), 'Building'), '002-b.md': full(2, 'B') });
  const says = (running) => { p.put('docs/status.md', `# Status\n\n## Running\n\n${running}\n\n## Else\n\nStep 2.\n`); return stepProblems(p.root, ['docs/status.md']).join('\n'); };
  assert.equal(says('- Step 1: `session_a`'), '');
  assert.equal(says('- Step 1, 2 commits so far'), '');
  assert.match(says('(nothing yet)'), /is being built, and no status file names step 1/);
  assert.match(says('- Steps 1 and 2.'), /says step 2 is running, and docs\/plan\/002-b\.md says it is Wish/);
});
test('the numbers a sentence names, however it is written', () => {
  for (const [t, want] of [['step 1 and step 5', [[1, 5]]], ['step 1 and 5', [[1, 5]]], ['steps 1, 2 and step 5', [[1, 2, 5]]], ['step 1, step 5', [[1, 5]]], ['Step 1, 2 and 9 are in.', [[1, 2, 9]]], ['steps 1, 2, and 3', [[1, 2, 3]]],
    ['Build step 4. It uses the login of step 3.', [[4], [3]]], ['Steps 1 and 2, 27 December 2026: both in.', [[1, 2]]], ['Step 1, 27 Dec', [[1]]], ['Step 2, 3 commits so far', [[2]]], ['step 12.', [[12]]], ['Steps 1 and 3, 2 commits so far', [[1, 3]]], ['Step 99 may be in.', [[99]]], ['Steps 2 and 3 marked ready', [[2, 3]]], ['steps 1 and 5 may start', [[1, 5]]], ['Step 1, 27 May 2026', [[1]]], ['Steps 1 and 2, 5 March: in', [[1, 2]]], ['steps 1 and 2 and 3', [[1, 2, 3]]], ['step 2.1, step 4a', []]]) assert.deepEqual(named(t), want, t);
});
test('a step outside its folder is refused', () => {
  const p = project(two);
  p.put('notes/wish.md', full(7, 'Hidden'));
  assert.match(stepProblems(p.root, ['notes/wish.md'])[0], /outside docs\/plan/);
});
test('a new step takes the next number, and passes once it is filled in', () => {
  const p = project(two);
  assert.match(p.run('--new', 'Save a report as PDF').stdout, /^Step 3: docs\/plan\/003-save-a-report-as-pdf\.md/);
  assert.match(stepProblems(p.root, []).join(), /nothing stands under "### You asked"/);
  assert.equal(p.run('--new', 'dark mode').status, 1);
});
test('like steps are found before a new one is made', () => {
  const p = project(two);
  assert.match(p.run('--find', 'a darker mode for the evening').stdout, /^2\. Dark mode/);
  assert.match(p.run('--find', 'printing').stdout, /^No step shares/);
});
test('a project that keeps its plan another way is left alone', () => {
  const p = project();
  fs.rmSync(path.join(p.root, 'docs/plan'), { recursive: true });
  assert.deepEqual(stepProblems(p.root, []), []);
});
