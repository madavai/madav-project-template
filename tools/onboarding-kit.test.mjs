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

test('a long check is GitHub\'s, none is lost on the way, and nothing merges before it has ended green', () => {
  const at = (f) => fs.readFileSync(path.join(root, '.claude', f), 'utf8');
  const rule = at('skills/check-step/SKILL.md').split('## A check that takes longer than about ten minutes')[1] ?? '';
  for (const part of ['It runs on GitHub, split over several machines', 'no check is ever left out', '`if: always()`', 'counted against all the checks there were before the move', 'require that last job on `main`', 'marks its pull request ready when its quick checks pass',
    'An older check stays as it is', 'started at once, without waiting for GitHub', '**Nothing merges** before the review has passed and every check on GitHub has ended green', 'tell the owner what a check would use', 'Never propose to make a repository public for this.']) assert.ok(rule.includes(part), part);
  for (const s of ['write-brief', 'full-walk']) assert.ok(at(`skills/${s}/SKILL.md`).includes('(the skill `check-step`, last part)'), s);
  assert.match(at('skills/merge-and-report/SKILL.md'), /\*\*Direct session\*\*: when the owner says the build is good, and every check of the pull request has ended green/);
  assert.match(at('skills/merge-and-report/SKILL.md'), /checks are green on the very commit that is merged/);
  assert.match(at('agents/reviewer.md'), /A long one is GitHub's: say whether it has ended/);
  assert.match(fs.readFileSync(path.join(root, 'docs/onboarding-kit.html'), 'utf8'), /A check that takes long runs there on several machines at once/);
});

test('a stage closes only on a full walk that passes, and a rule that lasts is no status', () => {
  const at = (f) => fs.readFileSync(path.join(root, f), 'utf8'), skill = (s) => at(`.claude/skills/${s}/SKILL.md`);
  assert.match(at('AGENTS.md'), /^- A stage or round closes only on a full walk that passes\. A red one goes to the owner and is mended first; the next stage waits\./m);
  for (const part of ['nothing is red but what the owner has accepted by name', 'never explained away', 'the next stage does not begin', 'run the whole walk again']) assert.ok(skill('full-walk').includes(part), part);
  assert.match(skill('merge-and-report'), /When a round closes [^\n]*, on a full walk that passes/);
  assert.match(skill('merge-and-report'), /It is finished only on a full walk that passes\./);
  assert.match(skill('handoff'), /\*\*A rule is no status\.\*\* What still holds after the next handover [^\n]* goes to a page of `docs\/reference\/`[^\n]*"Read first: `<that page>`"/);
  for (const f of ['.claude/skills/handoff/SKILL.md', '.claude/after-compact.md', '.claude/skills/reference-pages/SKILL.md']) assert.match(at(f), /names under "Read first"/, f);
  assert.match(at('AGENTS.md'), /^- Run the full walk before the session closes [^\n]* A stage or round closes only when it passes\.$/m);
  assert.match(at('docs/status.md'), /A rule that lasts stands in `docs\/reference\/` or `docs\/decisions\.md`, and is only named here\./);
});

test('a brainstorm has its own procedure and folder, and nothing of it is written down as agreed', () => {
  const at = (f) => fs.readFileSync(path.join(root, f), 'utf8'), skill = (s) => at(`.claude/skills/${s}/SKILL.md`);
  const said = skill('brainstorm');
  for (const part of ['**Nothing goes into `docs/blueprint.md`, `docs/plan/` or `docs/decisions.md`** until he says "Draft the blueprint".', 'No step, no brief, no worker and no review', '`docs/brainstorm/<subject>.md`', '**It is the memory of the brainstorm: the chat is not.**',
    '- Kind: Brainstorm, open', '**Rewritten after every round, never added to.**', '"Read first: `docs/brainstorm/<subject>.md`"', '**Advise and challenge.**', '**what goes into a mock is built a second time in the product.**', 'It is never product code',
    'start the next session yourself', 'its tags hold `brainstorm`', 'from the notes, never from memory of the talk', '"- Kind: Brainstorm, drafted into the blueprint on <date>"',
    'ask once, as a selectable prompt. Never write a thought down as if it were agreed.', 'Your advice is never his decision.', 'It stands beside its notes, in `docs/brainstorm/<subject>/`', 'Only an open subject is drafted',
    '**Ask what goes in, as a selectable prompt, and wait.** Only what he says yes to is sorted.', 'Nothing is written into the blueprint, the plan or the decisions before his answer.', 'becomes a decision on his yes',
    '**A coordinator** hands over by the skill `handoff`, as ever', 'Never a second session beside it.']) assert.ok(said.includes(part), part);
  assert.match(said, /^description: [^\n]*"I am brainstorming"[^\n]*"I am still thinking"/m, 'the words that call the procedure');
  assert.match(skill('make-blueprint'), /^description: [^\n]*"draft the blueprint"/m);
  assert.match(skill('make-blueprint'), /sort from its notes in `docs\/brainstorm\/`, never from memory of the talk/);
  assert.equal(kit.split('["docs/brainstorm/", "what you are still thinking about"]').length - 1, 3, 'in the folders of each kind of project');
  assert.ok(kit.includes('<code>docs/brainstorm/</code> <code>docs/status-report.html</code>'), 'among the folders of the first minute');
  assert.ok(at('README.md').includes('only what you approve stands in it. "Draft what we discussed"'));
  // The form in the procedure is the one the shape check and his page read.
  assert.match(said, /^# Brainstorm: [^\n]+\n\n- Kind: Brainstorm, open\n\n[^\n]+\n\n## Your words that hold\n\n## What we think now\n\n## Still open\n\n## Turned down, and why\n\n## The mock$/m);
  assert.match(at('AGENTS.md'), /^- Capture first, or brainstorm while he is still thinking \(the skill `brainstorm`\)\. Build only after the owner says "start building"\.$/m);
  assert.match(skill('make-blueprint'), /\*\*He is still thinking\*\* [^\n]*: the skill `brainstorm` comes first, and nothing is sorted into the chapters\./);
  assert.match(skill('make-blueprint'), /Say 'I am brainstorming' if you are still thinking\./);
  for (const s of ['start-project', 'capture-observation', 'record-decision']) assert.ok(skill(s).includes('the skill `brainstorm`'), s);
  assert.ok(skill('status-report').includes('`docs/brainstorm/<subject>.md`'));
  assert.ok(fs.existsSync(path.join(root, 'docs/brainstorm/README.md')));
  for (const part of ['**"I am brainstorming"**', '| "I am brainstorming" |', '| "Draft the blueprint" |', '| `docs/brainstorm/` |']) assert.ok(at('README.md').includes(part), part);
  for (const part of ["['I am brainstorming',", "['Draft the blueprint',", "['docs/brainstorm/', 'message-square', 'Your brainstorm',", 'Say <b>“I am brainstorming”</b> first']) assert.ok(kit.includes(part), part);
});

test('another repository is read from a copy or by a helper, and never added to a session that builds', () => {
  const skill = (s) => fs.readFileSync(path.join(root, '.claude/skills', s, 'SKILL.md'), 'utf8');
  const said = skill('another-repository');
  for (const part of ['**So a repository is never added to a session that builds, coordinates or reviews.**', '**A public repository** (the template, the House theme): read a copy.', 'git clone --depth 1 https://github.com/<owner>/<name> <folder>', 'Never call `add_repo` for it.',
    '**A private repository**: a helper session reads it, and this session never does.', 'its tags hold `checker`', '**A public project takes in no private file.**', 'in a new session that has this repository alone', 'Clone it into a folder outside the project', 'without `--depth 1` where its history is needed',
    'which session it answers to', '**files**: it starts on this project, adds the private repository there, and brings the files in as a pull request, which is reviewed and merged like any other.', 'It does nothing else and ends when that is done.',
    'never a file\'s lines word for word, unless the owner has said yes to those files by name.', 'Where this session cannot start one (the last part of the skill `handoff` says when), say what is needed and from where, and stop there',
    'Another company\'s code is never read this way']) assert.ok(said.includes(part), part);
  assert.match(said, /^description: [^\n]*Use before a repository is added to this session/m);
  // Every procedure that sends a session to another repository says how it is read.
  const all = fs.readdirSync(path.join(root, '.claude/skills')).filter((s) => s !== 'another-repository');
  const sends = all.filter((s) => /madavai\/madav-(?:house-theme|project-template)`|the template's `main`/.test(skill(s)) && /\bGet\b[^\n]*`main`/.test(skill(s)));
  assert.deepEqual(sends.sort(), ['adopt-template', 'update-rules', 'update-theme']);
  for (const s of [...sends, 'brainstorm', 'add-feature']) assert.ok(skill(s).includes('(the skill `another-repository`)'), s);
  assert.match(skill('update-rules'), /as a copy with its whole history, never by adding it to this session/);
  for (const s of sends) assert.match(skill(s), /as a copy[^\n]*never by adding it to this session/, s);
  assert.ok(kit.includes('reads a copy of it, and never adds it'));
});

test('a session that builds nothing of the product may have a second repository, and says so once', () => {
  const said = fs.readFileSync(path.join(root, '.claude/skills/another-repository/SKILL.md'), 'utf8');
  for (const part of ['**A session that builds nothing of the product, coordinates no build and reviews none may have a second repository**, where the owner gave it for reference: a talk with him, a look-up, a brainstorm.',
    'Its locks are off. It says so once, never again, and carries on: it asks for no new session.', 'It still runs the set-up and the gate by hand', 'watches its own context window',
    'What is to be built from it is built in a session that has this repository alone.', 'Nothing of a private repository goes into a public project without the owner\'s yes.',
    '**A session that builds, coordinates or reviews has one all the same**, by mistake, because the owner gave it, or because the work must change both: the locks are off.',
    'Say so once (`AGENTS.md`, "Everyone") and stop at the next clean point.', 'any other session by telling the owner.']) assert.ok(said.includes(part), part);
  assert.match(said, /^description: [^\n]*and when the owner gave this session a second repository\.$/m);
  const page = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.ok(page.includes('For a session that builds, choose that one repository alone') && page.includes('Where you only discuss or look something up, a second one does no harm.'));
  for (const part of ['For a session that builds, choose that one alone', 'Where you only discuss or look something up, a second one does no harm. The session reads the rules by itself.', 'Then, where the session builds, start a new one with your project alone.',
    'A session that builds and needs something from another project reads a copy of it', 'A session where you only discuss or look something up may have a second project.']) assert.ok(kit.includes(part), part);
});
