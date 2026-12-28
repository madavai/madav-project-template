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

const NOON = '2026-01-01T12:00:00Z';
const answered = (tokens, more = {}) => ({ type: 'assistant', timestamp: NOON, isSidechain: false, message: { usage: { input_tokens: 2, cache_read_input_tokens: tokens - 3002, cache_creation_input_tokens: 2000, output_tokens: 1000 } }, ...more });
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

const compacted = (preTokens, uuid = `c${preTokens}`, trigger = 'auto', timestamp = '2026-01-01T12:02:00Z') => ({ type: 'system', subtype: 'compact_boundary', uuid, timestamp, compactMetadata: { trigger, preTokens } });

test('before the first compaction it is told to write, never to hand over, and no worker is refused', () => {
  const s = session();
  assert.equal(s.after(239000), null);
  assert.match(s.after(241000), /241,000 tokens, 60% of 400,000, where a session is compacted when nothing else is set; not compacted yet.*brings its status file fully up to date.*may be compacted once/);
  for (const tokens of [260000, 285000, 330000, 399000, 450000, 590000]) assert.equal(s.after(tokens), null, `${tokens}`);
  assert.match(s.after(601000), /60% of 1,000,000; not compacted yet/, 'a session that is larger than usual is told again');
  assert.equal(s.after(780000), null);
  assert.equal(s.start(NEW, { tags: ['worker'] }), null);
});

test('after the one compaction it hands over at 70% of where it was compacted, told again until it does', () => {
  const s = session();
  s.after(780000);
  s.add(compacted(785000));
  assert.equal(s.call(), null);
  for (const tokens of [60000, 285000, 460000]) assert.equal(s.after(tokens), null, `${tokens}`);
  assert.match(s.after(472000), /60% of 785,000; compacted once.*status file.*At 70% it hands over/);
  assert.equal(s.after(545000), null, '69%');
  assert.match(s.after(550000), /70% of 785,000; compacted once.*handover is due.*hands over with the skill `handoff`/);
  assert.equal(s.after(560000), null);
  assert.match(s.after(574000), /73%/);
  assert.match(s.after(700000), /89%/);
});

test('a session of the usual size hands over by its own size', () => {
  const s = session();
  s.add(answered(366000), compacted(367000));
  assert.equal(s.after(250000).includes('handover is due'), false);
  assert.match(s.after(257000), /70% of 367,000.*handover is due/);
});

test('after a second compaction the handover is due at once', () => {
  const s = session();
  s.add(answered(780000), compacted(785000), answered(780000), compacted(786000, 'second'), answered(50000));
  assert.match(s.call().additionalContext, /compacted 2 times.*handover is due/);
  assert.equal(s.start(NEW, { tags: ['worker'] }).permissionDecision, 'deny');
});

test('a compaction by hand, or early while idle, says nothing about the size', () => {
  for (const line of [compacted(90000, 'hand', 'manual'), compacted(320000, 'hand', 'manual'), ...[90000, 320000, 600000].map((n) => compacted(n, 'idle', 'auto', '2026-01-01T12:40:00Z')), compacted(320000, 'none', 'auto', null)]) {
    const s = session();
    s.add(answered(90000), line);
    assert.equal(s.after(120000), null);
    assert.equal(s.after(300000)?.includes('handover is due'), false);
    assert.equal(s.start(NEW, { tags: ['worker'] }), null);
    assert.match(s.after(710000), /71% of 1,000,000; compacted once.*handover is due/);
  }
});

test('a full session is known at any size, also after a long tool', () => {
  const s = session();
  s.add(answered(265000), { type: 'user', timestamp: '2026-01-01T12:39:00Z', message: { content: [{ type: 'tool_result', content: 'done' }] } }, compacted(267000, 'full', 'auto', '2026-01-01T12:40:00Z'), answered(180000));
  assert.equal(s.call()?.additionalContext.includes('handover is due'), false);
  assert.match(s.after(188000), /70% of 267,000.*handover is due/);
});

test('a waiting session that is woken by a message and then compacted was idle', () => {
  const s = session();
  s.add(answered(320000), { type: 'user', timestamp: '2026-01-01T12:39:50Z', message: { content: 'go on' } }, compacted(320000, 'woken', 'auto', '2026-01-01T12:40:00Z'));
  assert.equal(s.after(230000), null);
  assert.equal(s.start(NEW, { tags: ['worker'] }), null);
});

test('a handover that is due stays due when the session goes a little past its size', () => {
  const s = session();
  s.add(answered(366000), compacted(367000), answered(368000));
  assert.match(s.call().additionalContext, /100% of 367,000.*handover is due/);
});

test('a size that the session has passed is not its size', () => {
  const s = session();
  s.add(answered(320000), compacted(320000));
  assert.equal(s.after(500000), null);
  assert.equal(s.start(NEW, { tags: ['worker'] }), null);
});

test('a size that is set for all to see is followed', () => {
  assert.match(session(1000000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '1M' }).after(610000), /61% of 1,000,000;/);
  assert.equal(session(1000000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '1M' }).after(300000), null);
  assert.match(session(1000000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '500k' }).after(310000), /62% of 500,000;/);
  assert.match(session(200000, { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '500000' }).after(122000), /61% of 200,000;/);
  assert.match(session(200000).after(122000), /61% of 200,000;/);
});

test('when the handover is due no worker is started, and the new coordinator is', () => {
  const s = session();
  s.add(answered(780000), compacted(785000), answered(540000));
  assert.equal(s.start(NEW, { tags: ['worker'] }), null, '68%');
  s.add(answered(570000));
  for (const [tool, input] of [[NEW, { tags: ['worker'] }], [NEW, { title: 'Worker of step 12' }], ['Agent', { subagent_type: 'worker' }]]) {
    const said = s.start(tool, input);
    assert.equal(said?.permissionDecision, 'deny', JSON.stringify(input));
    assert.match(said.permissionDecisionReason, /72% of 785,000.*no new worker is started/);
  }
  for (const [tool, input] of [[NEW, { tags: ['coordinator'], title: 'Coordinator 2' }], [NEW, { tags: ['reviewer'] }], ['Agent', { subagent_type: 'reviewer' }], ['Agent', {}]]) assert.equal(s.start(tool, input), null, JSON.stringify(input));
});

test('each look reads on from the last one, and a record that was cut short is read anew', () => {
  const s = session();
  s.add(answered(780000), compacted(785000));
  assert.equal(s.call(), null);
  const half = JSON.stringify(answered(560000));
  fs.appendFileSync(s.file, half.slice(0, 40));
  assert.equal(s.call(), null, 'a line that is still being written');
  fs.appendFileSync(s.file, `${half.slice(40)}\n`);
  assert.match(s.call().additionalContext, /71% of 785,000; compacted once/);
  fs.writeFileSync(s.file, `${JSON.stringify(compacted(785000))}\n${JSON.stringify(answered(600000))}\n`);
  assert.match(s.call().additionalContext, /76% of 785,000; compacted once/, 'the same compaction is not counted twice');
});

test("a helper's memory is not the session's", () => {
  const s = session();
  s.add(answered(100000), answered(390000, { isSidechain: true }));
  assert.equal(s.call(), null);
  s.add(answered(390000));
  assert.equal(s.call({ agent_id: 'a1' }), null);
});

test('a long record is read whole, past what is not an answer', () => {
  const s = session();
  s.add(answered(300000), { type: 'user', message: { content: 'x'.repeat(1500000) } }, answered(0 + 3002, { message: { model: '<synthetic>', usage: { input_tokens: 0, output_tokens: 0 } } }), '{"half a li');
  assert.match(s.call().additionalContext, /75% of 400,000/);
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
  assert.match(s.run('', '--show'), /^120,000 tokens, 30% of 400,000.*; not compacted yet\. Measured/);
});

test('the numbers are the ones of the rulebook, and the app runs it', async () => {
  const { WRITE, HAND_OVER } = await import('./memory-check.mjs');
  const rules = fs.readFileSync(path.join(HOME, 'AGENTS.md'), 'utf8');
  assert.match(rules, new RegExp(`^- At ${WRITE}% of its context window: brings the status file`, 'm'));
  assert.match(rules, new RegExp(`^- At ${HAND_OVER}% after that compaction, at once after a second: stops at the next clean point`, 'm'));
  const { hooks } = JSON.parse(fs.readFileSync(path.join(HOME, '.claude/settings.json'), 'utf8'));
  const runs = (list) => list.filter((h) => JSON.stringify(h).includes('memory-check.mjs')).map((h) => h.matcher);
  assert.deepEqual([runs(hooks.PostToolUse), runs(hooks.PreToolUse)], [[undefined], [`${NEW}|Agent`]]);
});
