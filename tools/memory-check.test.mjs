// The memory check, run as the app runs it: the call on its input, and a session's record on disk.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL = path.join(HOME, 'tools', 'memory-check.mjs');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const answered = (tokens, more = {}) => ({ type: 'assistant', isSidechain: false, message: { usage: { input_tokens: 2, cache_read_input_tokens: tokens - 3002, cache_creation_input_tokens: 2000, output_tokens: 1000 } }, ...more });
function session(size = 1000000, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-'));
  made.push(dir);
  const file = path.join(dir, 'record.jsonl');
  fs.writeFileSync(file, '');
  const add = (...lines) => fs.appendFileSync(file, lines.map((l) => (typeof l === 'string' ? l : JSON.stringify(l)) + '\n').join(''));
  const vars = { ...process.env, TMPDIR: dir, TEMP: dir, TMP: dir, CLAUDE_PROJECT_DIR: HOME, ...env };
  if (!env.CLAUDE_CODE_AUTO_COMPACT_WINDOW) delete vars.CLAUDE_CODE_AUTO_COMPACT_WINDOW;
  const run = (input, ...args) => {
    const r = spawnSync(process.execPath, [TOOL, ...args], { input, encoding: 'utf8', env: vars });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const call = (more = {}) => {
    const out = run(JSON.stringify({ hook_event_name: 'PostToolUse', session_id: 'one', transcript_path: file, cwd: HOME, tool_name: 'Bash', context_window: { context_window_size: size }, ...more }));
    return out ? JSON.parse(out).hookSpecificOutput : null;
  };
  const after_ = (tokens) => { add(answered(tokens)); return call()?.additionalContext ?? null; };
  const start = (tool_name, tool_input) => call({ hook_event_name: 'PreToolUse', tool_name, tool_input });
  return { file, add, run, call, after: after_, start };
}
const NEW = 'mcp__claude-code-remote__create_session';

test('told once at 60%, and from 70% on again until the handover', () => {
  const s = session();
  assert.equal(s.after(120000), null);
  assert.equal(s.after(239000), null, '59%');
  assert.match(s.after(241000), /used 60% .*\(241,000 of 400,000 tokens.*brings its status file fully up to date/);
  assert.equal(s.after(260000), null, 'told already');
  assert.match(s.after(281000), /used 70% .*hands over with the skill `handoff`/);
  assert.equal(s.after(286000), null);
  assert.match(s.after(293000), /used 73%/);
  assert.match(s.after(330000), /used 82%/);
});

test('after a compaction it counts from the start again', () => {
  const s = session();
  assert.match(s.after(300000), /75%/);
  s.add({ type: 'system', subtype: 'compact_boundary' });
  assert.equal(s.call(), null);
  assert.equal(s.after(60000), null);
  assert.match(s.after(245000), /61%/);
});

test('it counts to where the session is compacted, not to the end of a large window', () => {
  assert.match(session(200000).after(142000), /71% .*of 200,000/);
  assert.match(session(1000000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '1M' }).after(710000), /71% .*of 1,000,000/);
  assert.match(session(1000000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '500k' }).after(310000), /62% .*of 500,000/);
  assert.match(session(200000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '500000' }).after(122000), /61% .*of 200,000/);
});

test('from 70% on no worker is started, and the new coordinator is', () => {
  const s = session();
  s.add(answered(270000));
  assert.equal(s.start(NEW, { tags: ['worker'] }), null, '67%');
  s.add(answered(290000));
  for (const [tool, input] of [[NEW, { tags: ['worker'] }], [NEW, { title: 'Worker of step 12' }], ['Agent', { subagent_type: 'worker' }]]) {
    const said = s.start(tool, input);
    assert.equal(said?.permissionDecision, 'deny', JSON.stringify(input));
    assert.match(said.permissionDecisionReason, /72% .*From 70% on no new worker is started/);
  }
  for (const [tool, input] of [[NEW, { tags: ['coordinator'], title: 'Coordinator 2' }], [NEW, { tags: ['reviewer'] }], ['Agent', { subagent_type: 'reviewer' }], ['Agent', {}]]) assert.equal(s.start(tool, input), null, JSON.stringify(input));
});

test("a helper's memory is not the session's", () => {
  const s = session();
  s.add(answered(100000), answered(390000, { isSidechain: true }));
  assert.equal(s.call(), null);
  s.add(answered(300000));
  assert.equal(s.call({ agent_id: 'a1' }), null);
});

test('a long record is read from its end, past what is not an answer', () => {
  const s = session();
  s.add(answered(300000), { type: 'user', message: { content: 'x'.repeat(1500000) } }, answered(0 + 3002, { message: { model: '<synthetic>', usage: { input_tokens: 0, output_tokens: 0 } } }), '{"half a li');
  assert.match(s.call().additionalContext, /75%/);
});

test('when it cannot measure it says so once, and stops nobody', () => {
  for (const broken of [{ transcript_path: '/nowhere/record.jsonl' }, { transcript_path: undefined }, { context_window: undefined }]) {
    const s = session();
    s.add(answered(390000));
    assert.match(s.call(broken).additionalContext, /cannot measure this session: .*Tell the owner/);
    assert.equal(s.call(broken), null);
    assert.equal(s.call({ ...broken, hook_event_name: 'PreToolUse', tool_name: NEW, tool_input: { tags: ['worker'] } }), null);
    assert.match(s.run('', '--show'), /It could not measure/);
  }
  assert.equal(session().run('not a call'), '');
});

test('by hand it shows what it last measured', () => {
  const s = session();
  assert.match(s.run('', '--show'), /Nothing was measured/);
  s.after(120000);
  assert.match(s.run('', '--show'), /^30% of the context window is used: 120,000 of 400,000 tokens/);
});

test('the numbers are the ones of the rulebook, and the app runs it', async () => {
  const { WRITE, HAND_OVER } = await import('./memory-check.mjs');
  const rules = fs.readFileSync(path.join(HOME, 'AGENTS.md'), 'utf8');
  assert.match(rules, new RegExp(`^- At ${WRITE}% of its context window: brings the status file`, 'm'));
  assert.match(rules, new RegExp(`^- At ${HAND_OVER}%: stops at the next clean point`, 'm'));
  const { hooks } = JSON.parse(fs.readFileSync(path.join(HOME, '.claude/settings.json'), 'utf8'));
  const runs = (list) => list.filter((h) => JSON.stringify(h).includes('memory-check.mjs')).map((h) => h.matcher);
  assert.deepEqual([runs(hooks.PostToolUse), runs(hooks.PreToolUse)], [[undefined], [`${NEW}|Agent`]]);
});
