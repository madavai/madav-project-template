// The handover lock, run as the app runs it, in a small repository whose origin is a folder.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCK = path.join(HOME, 'tools', 'handover-lock.mjs');
const [NOW, BEFORE] = ['session_01Now', 'session_01Before'];
const FILE = 'docs/history/handover-store-2026-12-26.md';
const PAGE = `# Status

## Which build

The store

## Who coordinates

The second coordinator, \`${NOW}\`.

## Running

- S4, \`session_01Worker\`

## The short list of the handover

Handed over by \`${NOW}\`. What this page held before: \`${FILE}\`.

### Decided for the owner since the last handover

- A copy keeps its name.

### Faults found since the last handover

None.

## Waiting for the owner

None.
`;
const HISTORY = `# Before\n\nHanded over by \`${NOW}\`.\n`;
const NEXT = { title: 'Coordinator 3', tags: ['coordinator'], prompt: `Take over as coordinator of the store. Its status file is docs/status.md: read it. Report to session ${NOW}.` };
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function repo(files) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-'));
  made.push(top);
  const root = path.join(top, 'work');
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, stdio: 'pipe' });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', path.join(top, 'origin.git')]);
  fs.mkdirSync(root);
  git('init', '-q', '-b', 'main');
  git('remote', 'add', 'origin', path.join(top, 'origin.git'));
  const write = (more) => Object.entries(more).forEach(([f, text]) => {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), text);
  });
  write({ '.claude/skills/handoff/SKILL.md': fs.readFileSync(path.join(HOME, '.claude/skills/handoff/SKILL.md'), 'utf8'), ...files });
  git('add', '-A'); git('commit', '-qm', 'one'); git('push', '-q', 'origin', 'main');
  return { root, git, write };
}
function run(root, input, me = NOW) {
  const r = spawnSync(process.execPath, [LOCK], {
    input: typeof input === 'string' ? input : JSON.stringify({ tool_name: 'mcp__claude-code-remote__create_session', tool_input: input }),
    encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root, CLAUDE_CODE_REMOTE_SESSION_ID: me },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const refused = (said, words) => {
  assert.equal(said?.permissionDecision, 'deny');
  assert.match(said.permissionDecisionReason, words);
  assert.match(said.permissionDecisionReason, /^8\. /m);
};
const done = { 'docs/status.md': PAGE, [FILE]: HISTORY };

test('a handover that is done passes without a word', () => assert.equal(run(repo(done).root, NEXT), null));

test('each missing thing alone refuses the start, by its own reason', () => {
  const without = (a, b = '') => { assert.ok(PAGE.includes(a), a); return { ...done, 'docs/status.md': PAGE.replace(a, b) }; };
  for (const [files, words] of [
    [without(`, \`${NOW}\`.`, '.'), /does not say who coordinates/],
    [without('- S4, `session_01Worker`', '(nothing yet)'), /Nothing stands under "## Running"/],
    [without('## The short list of the handover', '## Else'), /has no part/],
    [without(`Handed over by \`${NOW}\``, `Handed over by \`${BEFORE}\``), /not of this handover/],
    [without(FILE, 'elsewhere'), /names no history file/],
    [{ 'docs/status.md': PAGE }, /is not on main/],
    [{ ...done, [FILE]: HISTORY.replace(NOW, BEFORE) }, /is not of this handover/],
    [without('### Faults found since the last handover', '### Else'), /has no heading "### Faults/],
    [without('- A copy keeps its name.'), /Nothing stands under "### Decided/],
  ]) {
    const said = run(repo(files).root, NEXT);
    refused(said, words);
    assert.equal(said.permissionDecisionReason.split('\n\n')[0].match(/^- /gm).length, 1, said.permissionDecisionReason);
  }
});

test('work that is not on main refuses the start', () => {
  const { root, git, write } = repo(done);
  write({ 'docs/decisions.md': '1. New.\n' });
  refused(run(root, NEXT), /Not committed in this session: docs\/decisions\.md/);
  git('add', '-A'); git('commit', '-qm', 'two');
  refused(run(root, NEXT), /not on main: docs\/decisions\.md/);
  git('push', '-q', 'origin', 'main');
  assert.equal(run(root, NEXT), null);
});

test('a session that is behind main is not held for it', () => {
  const { root, git, write } = repo(done);
  write({ 'docs/decisions.md': '1. New.\n' });
  git('add', '-A'); git('commit', '-qm', 'two'); git('push', '-q', 'origin', 'main'); git('reset', '-q', '--hard', 'HEAD~1');
  assert.equal(run(root, NEXT), null);
});

test('another session cannot hand over in the name of the coordinator', () => refused(run(repo(done).root, NEXT, 'session_01Else'), /this session is session_01Else/));

test('two builds: each handover is held to its own page', () => {
  const other = PAGE.replaceAll(NOW, 'session_01Other').replace('- A copy keeps its name.', '');
  const { root } = repo({ ...done, 'docs/status-app.md': other });
  assert.equal(run(root, NEXT), null);
  assert.equal(run(root, { ...NEXT, prompt: 'Take over as coordinator of the store.' }), null);
  refused(run(root, { ...NEXT, prompt: 'Take over as coordinator of the app. Its status file is docs/status-app.md.' }, 'session_01Other'), /docs\/status-app\.md/);
  refused(run(root, { ...NEXT, prompt: 'Take over as coordinator.' }, 'session_01Else'), /does not name its status file/);
});

test('the first coordinator of a build takes nothing over', () => {
  const { root } = repo({ 'docs/status.md': PAGE.replace(`, \`${NOW}\`.`, '.') });
  const first = 'You are the coordinator of a new build, the app.';
  assert.equal(run(root, { title: 'Coordinator', tags: ['coordinator'], prompt: first }), null);
  assert.equal(run(repo(done).root, { tags: ['coordinator'], prompt: `${first} Make docs/status-app.md.` }), null);
});

test('a role is never guessed: a start that names none is asked for it', () => {
  const { root } = repo({ 'docs/status.md': PAGE.replace('## The short list of the handover', '## Else') });
  for (const call of [
    { title: 'Section 17 coordinator, part 13', prompt: 'Read docs/status.md.' },
    { title: 'The store', prompt: 'Act as the coordinator of the store.' },
    { title: 'Continue the build', prompt: 'You take over the build of the store.' },
  ]) assert.match(run(root, call).permissionDecisionReason, /names no role/, call.title);
  refused(run(root, { title: 'Coordinator 3', prompt: 'Read docs/status.md.' }), /has no part/);
  refused(run(root, { tags: ['worker'], prompt: 'Take over as coordinator of the store.' }), /has no part/);
  assert.match(run(root, { tags: ['worker'], prompt: 'You are the worker of S5.' }).permissionDecisionReason, /names its branch/);
  for (const call of [
    { title: 'S5: the basket', tags: ['worker'], prompt: `You are the worker of S5, branch claude/step-s5. Your coordinator is ${NOW}. It blocks "Take over as coordinator of the store".` },
    { title: 'Worker S5: the basket', prompt: `Build it on claude/step-s5. Report to the coordinator, ${NOW}.` },
    { title: 'Review S4', tags: ['store', 'Reviewer'], prompt: 'You are the reviewer of S4, which you did not build.' },
  ]) assert.equal(run(root, call), null, call.title);
});

test('on arrival, what the status file leaves out is named', () => {
  const { root, git, write } = repo({ ...done, 'docs/status.md': PAGE.replace('- S4,', '- S4, #4,') });
  fs.mkdirSync(path.join(root, 'tools'));
  for (const f of ['handover-lock.mjs', 'plan.mjs']) fs.copyFileSync(path.join(HOME, 'tools', f), path.join(root, 'tools', f));
  const bin = path.join(root, '..', 'bin');
  fs.mkdirSync(bin);
  const arrive = (gh) => {
    fs.writeFileSync(path.join(bin, 'gh'), gh, { mode: 0o755 });
    return spawnSync(process.execPath, [path.join(root, 'tools', 'handover-lock.mjs'), '--arrive'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` } }).stdout;
  };
  const list = (...rows) => `#!/bin/sh\nprintf '${rows.join('\\n')}\\n'\n`;
  assert.match(arrive(list('4\\tclaude/s4\\tS4')), /^Every open pull request/);
  assert.match(arrive(list('4\\tclaude/s4\\tS4', '44\\tclaude/s9\\tS9')), /^- Open and on no status file: #44 S9/m);
  assert.match(arrive('#!/bin/sh\nexit 1\n'), /by hand/);
  write({ 'app.txt': 'new\n' });
  git('add', 'app.txt'); git('commit', '-qm', 'S4 is in'); git('push', '-q', 'origin', 'main');
  assert.match(arrive(list('4\\tclaude/s4\\tS4')), /Merged after the status files last changed \(1\): \w+ S4 is in/);
});

test('no step of the plan, no build', () => {
  const step = (n, state, more = '') => ({ [`docs/plan/00${n}-c${n}.md`]: `# ${n}. C${n}\n\n- State: ${state}\n- When: Now\n${more}` });
  const { root } = repo({ ...step(1, 'Ready'), ...step(2, 'Wish'), ...step(3, 'Building'), ...step(4, 'Ready', '- Waits for: 3\n'), ...step(5, 'Ready'), ...step(6, 'Ready', '- Stage: 1. First\n'), ...Object.fromEntries(Object.entries(step(7, 'Ready')).map(([f, t]) => [f, t.replace('When: Now', 'When: Next')])) });
  const start = (what, branch = `claude/step-${/\d+/.exec(what)?.[0] ?? 1}-a`) => run(root, { tags: ['worker'], prompt: `You are the worker of ${what}, branch ${branch}.` })?.permissionDecisionReason;
  assert.equal(start('step 6'), undefined, 'stage 1 comes first');
  assert.match(start('step 1'), /Step 6 comes before step 1 in the plan/);
  assert.equal(start('steps 6 and 1'), undefined);
  assert.equal(start('step 3'), undefined, 'one that is being built already goes on');
  assert.match(start('step 4'), /Step 4 waits for step 3/);
  assert.match(start('step 4. It uses the login of step 3'), /Step 4 waits for step 3/, 'a step it only speaks of is not started');
  for (const both of ['steps 6 and 2', 'step 6 and step 2', 'step 6 and 2', 'steps 6, 1 and step 2', 'step 6. Then build step 2', 'step 6. Step 2 may be built with it']) assert.match(start(both), /tep 2(?: is|, and that is a) Wish/, both);
  assert.equal(start('step 6. It uses the login of step 3'), undefined);
  assert.match(start('step 7'), /Step 7 is for Next/);
  assert.match(start('step 5'), /Step 6 comes before step 5/);
  assert.match(start('step 6', 'claude/step-basket'), /carries the number of its step: claude\/step-6-/);
  assert.match(start('step 6', 'claude/step-1-a'), /carries the number of its step/);
  assert.match(start('the basket'), /names the step it builds/);
  assert.match(start('step 2'), /Step 2 is Wish/);
  assert.match(start('steps 1 and 2'), /Step 2 is Wish/);
  assert.match(start('step 9'), /Step 9 is not on main/);
});

test('a fault of the lock never stops anybody', () => {
  assert.match(run(repo(done).root, '{oops').additionalContext, /could not look/);
  const { root, git } = repo(done);
  git('remote', 'set-url', 'origin', path.join(root, 'gone'));
  const said = run(root, NEXT);
  assert.equal(said.permissionDecision, undefined);
  assert.match(said.additionalContext, /could not look/);
});

const RULE = "- A worker's model: `claude-big-1` at `medium` or higher, never less. For a harder step `claude-huge-1` at `medium`: the brief says why.\n";
const STEP = { 'docs/plan/001-a.md': '# 1. A\n\n- State: Ready\n- When: Now\n' };

test('a worker starts on the model and the effort the settings allow, never on less', () => {
  const { root } = repo({ 'CLAUDE.md': RULE, ...STEP });
  const start = (more, role = 'worker') => run(root, { tags: [role], prompt: `You are the ${role} of step 1, branch claude/step-1-a.`, ...more })?.permissionDecisionReason;
  for (const effort of ['medium', 'high', 'xhigh', 'max']) assert.equal(start({ model: 'claude-big-1', effort }), undefined, effort);
  assert.equal(start({ model: 'claude-huge-1', effort: 'medium' }), undefined);
  assert.match(start({}), /This one: no model, no effort\. The rule: `claude-big-1` at `medium` or higher/);
  assert.match(start({ model: 'claude-big-1' }), /no effort/);
  for (const less of [{ model: 'claude-big-1', effort: 'low' }, { model: 'claude-small-1', effort: 'max' }, { model: 'claude-huge-1', effort: 'high' }, { model: 'big', effort: 'high' }]) assert.match(start(less), /as CLAUDE\.md allows them/, JSON.stringify(less));
  assert.equal(start({}, 'reviewer'), undefined, 'the rule is for workers');
});

test('a project that names no model for its workers starts them as before', () => {
  const { root } = repo({ 'CLAUDE.md': "- A worker's model: the coordinator chooses.\n", ...STEP });
  assert.equal(run(root, { tags: ['worker'], prompt: 'You are the worker of step 1, branch claude/step-1-a.' }), null);
});

test('a worker started inside a session runs on what the settings allow too', () => {
  const [settings, role] = ['CLAUDE.md', '.claude/agents/worker.md'].map((f) => fs.readFileSync(path.join(HOME, f), 'utf8'));
  const rule = /^- A worker's model: .*$/m.exec(settings)[0];
  if (!/`[^`]+` at `[a-z]+`/.test(rule)) return;
  const [model, effort] = ['model', 'effort'].map((k) => new RegExp(`^${k}: (\\S+)$`, 'm').exec(role)?.[1]);
  const { root } = repo({ 'CLAUDE.md': `${rule}\n`, ...STEP });
  assert.equal(run(root, { tags: ['worker'], prompt: 'You are the worker of step 1, branch claude/step-1-a.', model, effort }), null);
});

test('a brainstorm starts its next session under its own name', () => {
  const { root } = repo(done);
  const carry = 'Carry on the brainstorm of the engine. Read docs/status.md and docs/brainstorm/engine.md. You are the session he talks to.';
  assert.equal(run(root, { title: 'The engine', tags: ['brainstorm'], prompt: carry }), null);
  assert.equal(run(root, { title: 'Brainstorm: the engine', prompt: carry }), null);
  assert.match(run(root, { title: 'The engine', prompt: carry }).permissionDecisionReason, /names no role[^\n]*brainstorm/);
});
