// The cards: the tool run as a session runs it, and the check that the shape check calls.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cardProblems, cards, listText } from './cards.mjs';

const TOOL = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cards.mjs');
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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
  made.push(root);
  fs.mkdirSync(path.join(root, 'tools'));
  fs.copyFileSync(TOOL, path.join(root, 'tools', 'cards.mjs'));
  fs.mkdirSync(path.join(root, 'docs', 'requirements'), { recursive: true });
  const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
  Object.entries(files).forEach(([f, t]) => put(`docs/requirements/${f}`, t));
  put('docs/requirements.md', listText(cards(root)));
  return { root, put, run: (...a) => spawnSync(process.execPath, [path.join(root, 'tools', 'cards.mjs'), ...a], { encoding: 'utf8' }) };
}
const two = { '001-login-page.md': full(1, 'Login page'), '002-dark-mode.md': full(2, 'Dark mode', '- Group: Look\n') };

test.skip('good cards and their list pass', () => {
  const p = project(two);
  assert.deepEqual(cardProblems(p.root, ['docs/requirements/001-login-page.md']), []);
  assert.match(fs.readFileSync(path.join(p.root, 'docs/requirements.md'), 'utf8'), /- \[1\. Login page\]\(requirements\/001-login-page\.md\): Wish, Now\n\n### Look\n\n- \[2\. Dark mode\]/);
});
test('each fault alone is named', () => {
  const card = (a, b) => ({ ...two, '001-login-page.md': two['001-login-page.md'].replace(a, b) });
  for (const [files, words] of [
    [{ ...two, '003-dark-mode-again.md': full(3, 'Dark  Mode!') }, /title "dark mode" is 002-dark-mode\.md's already/],
    [{ ...two, '002-other.md': full(2, 'Other') }, /number 2 is/],
    [{ ...two, 'shot.png': 'x' }, /only cards stand here/],
    [card('# 1.', '# 9.'), /first line must be/],
    [card('State: Wish', 'State: Maybe'), /State: " is one of/],
    [card('When: Now', 'When: Soon'), /When: " is one of/],
    [card('## Ifs and buts', '## Else'), /is missing "## Ifs and buts"/],
    [card('- 24 December 2026: "Login page, please."', '(his words)'), /nothing stands under "### You asked"/],
    [card('### Turned down, and why', '### Else'), /is missing "### Turned down, and why"/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'].replace('I press it and see it.', '')) }, /"## Good looks like", and a card that is Ready/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'].replace('It is needed.', '')) }, /"## Why you want it", and a card that is Ready/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md']).replace('### Still open\n\nNone.', '### Still open\n\n- With a password?') }, /a question is still open/],
    [card('State: Wish', 'State: Ready'), /nothing is agreed until the owner/],
    [{ ...two, '001-login-page.md': agreed(two['001-login-page.md'], 'Done') }, /"## Tried", and a card that is Done/],
  ]) {
    const out = cardProblems(project(files).root, []);
    assert.equal(out.length, 1, out.join('\n'));
    assert.match(out[0], words);
  }
});
test('a wish may still have open questions and nothing agreed; a ready card passes once all is there', () => {
  const wish = two['001-login-page.md'].replace('Login page.\n\n## Why', '\n\n## Why').replace('### Still open\n\nNone.', '### Still open\n\n- With a password?');
  assert.deepEqual(cardProblems(project({ '001-login-page.md': wish }).root, []), []);
  assert.deepEqual(cardProblems(project({ '001-login-page.md': agreed(two['001-login-page.md']) }).root, []), []);
});
test('what needs the owner stands first on the list', () => {
  const list = (files) => fs.readFileSync(path.join(project(files).root, 'docs/requirements.md'), 'utf8');
  const card = (n, state) => agreed(full(n, `Thing ${n}`), state).replace('## Tried\n', '## Tried\n\nThe reviewer, 25 December 2026.\n');
  const asks = full(1, 'Thing 1').replace('### Still open\n\nNone.', '### Still open\n\n- How large?');
  const text = list({ '001-a.md': asks, '002-b.md': card(2, 'Wish'), '003-c.md': card(3, 'Building'), '004-d.md': card(4, 'Done'), '005-e.md': card(5, 'Done'), '006-f.md': full(6, 'Thing 6') });
  assert.ok(text.includes(`## Waiting for you

- A question for you: [1](requirements/001-a.md)
- Agreed, and waiting for your "start building": [2](requirements/002-b.md)
- Done, and waiting for your approval: [4](requirements/004-d.md), [5](requirements/005-e.md)

## Being built now

[3](requirements/003-c.md)

## All cards
`), text);
  assert.match(list({ '006-f.md': full(6, 'Thing 6') }), /## Waiting for you\n\nNothing\.\n\n## Being built now\n\nNothing\./);
});
test("approved is the owner's word alone", () => {
  const card = agreed(full(1, 'Login page'), 'Approved').replace('## Tried\n', '## Tried\n\nThe reviewer, 25 December 2026.\n');
  assert.match(cardProblems(project({ '001-a.md': card }).root, [])[0], /owner's word alone/);
  assert.deepEqual(cardProblems(project({ '001-a.md': card.replace('- When', '- Approved: 25 December 2026, "It is good"\n- When') }).root, []), []);
});
test('a card outside its folder and a list that is behind are refused', () => {
  const p = project(two);
  p.put('notes/wish.md', full(7, 'Hidden'));
  assert.match(cardProblems(p.root, ['notes/wish.md'])[0], /outside docs\/requirements/);
  p.put('docs/requirements/001-login-page.md', two['001-login-page.md'].replace('When: Now', 'When: Next'));
  assert.match(cardProblems(p.root, [])[0], /behind its cards/);
  assert.equal(p.run('--write').status, 0);
  assert.deepEqual(cardProblems(p.root, []), []);
});
test('a new card takes the next number, is on the list, and passes once it is filled in', () => {
  const p = project(two);
  assert.match(p.run('--new', 'Save a report as PDF').stdout, /^Card 3: docs\/requirements\/003-save-a-report-as-pdf\.md/);
  assert.match(cardProblems(p.root, []).join(), /nothing stands under "### You asked"/);
  assert.equal(p.run('--new', 'dark mode').status, 1);
});
test('like cards are found before a new one is made', () => {
  const p = project(two);
  assert.match(p.run('--find', 'a darker mode for the evening').stdout, /^2\. Dark mode/);
  assert.match(p.run('--find', 'printing').stdout, /^No card shares/);
});
test('a project that keeps its requirements another way is left alone', () => {
  const p = project();
  fs.rmSync(path.join(p.root, 'docs/requirements.md'));
  assert.deepEqual(cardProblems(p.root, []), []);
});
