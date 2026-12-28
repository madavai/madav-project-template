#!/usr/bin/env node
// The memory check. A session is told how full its context window is, so that a coordinator hands over in time (AGENTS.md, "Coordinator").
// A coordinator is compacted once and carries on. It hands over in the round after that. The app runs this after every tool
// (.claude/settings.json, PostToolUse), and before a worker is started (PreToolUse):
// - at 60% of a round the session is told once: the status file is brought up to date;
// - after a compaction, from 70% on, it is told to hand over, and told again every few points until it does. A new worker is refused;
//   a new coordinator is not. After a second compaction the handover is due at once;
// - when it cannot read the session's record it says so once, and stops nobody.
// How large a round is: where this very session was compacted. Before its first compaction nobody knows it, so nothing is ever refused then.
// By hand: node tools/memory-check.mjs --show   what it last measured in this project.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WRITE = 60, HAND_OVER = 70;
const AGAIN = 3;
// Where a session is compacted when nothing else is set. An account, a settings file or the app may set it larger, and the app does not say so.
const USUAL = 400000;
// A session left idle can be compacted early, and that says nothing about its size. One that was full is compacted while it works.
const IDLE = 5 * 60 * 1000;

// How large a round is. `sure` when the session itself has shown it, or when it is set for all to see: only then is a handover asked for.
export function room(call, { tokens, limit }, env = process.env) {
  const size = Number(call.context_window?.context_window_size);
  if (!(size > 0)) throw new Error('the app does not say how large the context window is');
  const usual = Math.min(size, USUAL);
  if (limit > 0 && tokens <= limit * 1.1) return { window: Math.min(size, limit), sure: true };
  const said = /^(\d+(?:\.\d+)?)([kKmM]?)$/.exec(String(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW ?? '').trim());
  if (said) return { window: Math.min(size, Math.max(100000, Number(said[1]) * ({ k: 1e3, m: 1e6 }[said[2].toLowerCase()] ?? 1))), sure: true };
  return tokens > USUAL || usual === size ? { window: size, sure: true } : { window: usual, sure: false };
}

// What the session's record says, read on from where the last look ended: what the last answer took (0: nothing since it began or was
// compacted), the compactions, and how full it was when the app compacted it by itself.
export function look(file, was = {}) {
  if (!file || !fs.existsSync(file)) throw new Error("this session's record is not where the app says it is");
  const size = fs.statSync(file).size;
  const now = { read: 0, tokens: 0, limit: was.limit ?? 0, last: was.last ?? 0, seen: [...was.seen ?? []] };
  if (was.file === file && was.read <= size) Object.assign(now, { read: was.read, tokens: was.tokens });
  const fd = fs.openSync(file, 'r');
  try {
    let rest = Buffer.alloc(0);
    for (const part = Buffer.alloc(4 * 1024 * 1024); ;) {
      const n = fs.readSync(fd, part, 0, part.length, now.read + rest.length);
      if (!n) break;
      rest = Buffer.concat([rest, part.subarray(0, n)]);
      const end = rest.lastIndexOf(10) + 1;   // a line that is still being written waits for the next look
      for (const line of rest.subarray(0, end).toString('utf8').split('\n')) {
        // Work is an answer or what a tool gave back. A message that wakes a waiting session is not.
        const work = /"type":"(?:assistant|tool_result)"/.test(line) || line.includes('compact_boundary');
        const at = !work || line.includes('"isSidechain":true') ? 0 : Date.parse(/"timestamp":"([^"]+)"/.exec(line)?.[1] ?? '') || 0;
        const quiet = at && now.last ? at - now.last : Infinity;
        if (at) now.last = at;
        if (!line.includes('"usage"') && !line.includes('compact_boundary')) continue;
        let m;
        try { m = JSON.parse(line); } catch { continue; }
        if (m?.isSidechain) continue;   // a helper's memory is its own
        if (m?.type === 'system' && m.subtype === 'compact_boundary') {
          const id = m.uuid ?? m.timestamp ?? `${now.seen.length}`;
          if (!now.seen.includes(id)) now.seen.push(id);
          if (m.compactMetadata?.trigger === 'auto' && m.compactMetadata.preTokens > 0 && quiet < IDLE) now.limit = m.compactMetadata.preTokens;
          now.tokens = 0;
        }
        const u = m?.type === 'assistant' && m.message?.usage;
        const sum = u ? ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens'].reduce((t, k) => t + (Number(u[k]) || 0), 0) : 0;
        if (sum > 0) now.tokens = sum;
      }
      now.read += end;
      rest = Buffer.from(rest.subarray(end));
    }
  } finally { fs.closeSync(fd); }
  return { file, ...now };
}

const noteOf = (call) => path.join(os.tmpdir(), `madav-memory-${String(call.session_id ?? 'none').replace(/[^\w-]/g, '')}.json`);
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
const number = (n) => Math.round(n).toLocaleString('en-US');

const isWorker = (t = {}) => t.subagent_type === 'worker' || [t.tags ?? []].flat().some((x) => String(x).trim().toLowerCase() === 'worker') || /^\W*worker\b/i.test(String(t.title ?? ''));

const times = (n) => (n === 0 ? 'not compacted yet' : n === 1 ? 'compacted once' : `compacted ${n} times`);
const measured = (n) => `${number(n.tokens)} tokens, ${n.full}% of ${number(n.window)}${n.sure ? '' : ', where a session is compacted when nothing else is set'}; ${times(n.rounds)}`;

export function answer(call, env = process.env) {
  if (call.agent_id) return null;
  const before = call.hook_event_name === 'PreToolUse';
  if (before && !isWorker(call.tool_input)) return null;
  const note = noteOf(call), was = read(note);
  const keep = (now) => fs.writeFileSync(note, JSON.stringify({ project: env.CLAUDE_PROJECT_DIR ?? call.cwd, at: new Date().toISOString(), ...now }));
  let now;
  try {
    const seen = look(call.transcript_path, was);
    now = { ...seen, rounds: seen.seen.length, ...room(call, seen, env) };
  } catch (e) {
    if (before || was.blind) return null;
    keep({ blind: e.message });
    return { additionalContext: `The memory check cannot measure this session: ${e.message}. Tell the owner so in your next message, once. A coordinator watches its context window itself, and hands over by the rule of AGENTS.md.` };
  }
  now.full = Math.floor((now.tokens / now.window) * 100);
  const due = now.rounds > 1 || (now.rounds === 1 && now.sure && now.full >= HAND_OVER);
  const said = `The memory check: ${measured(now)}.`;
  if (before) {
    return !due ? null : { permissionDecision: 'deny', permissionDecisionReason: `${said} The handover is due, so no new worker is started. Hand over with the skill \`handoff\`: the new coordinator starts this one.` };
  }
  // The highest mark of this round that was told: 1 the status file, from 2 on the handover, one more every few points.
  const mark = due ? 2 + Math.max(0, Math.floor((now.full - (now.rounds > 1 ? 0 : HAND_OVER)) / AGAIN)) : now.full >= WRITE ? 1 : 0;
  const told = was.rounds === now.rounds && was.window === now.window ? was.mark ?? 0 : 0;
  keep({ ...now, mark: Math.max(mark, told) });
  if (mark <= told) return null;
  return { additionalContext: due
    ? `${said} The handover is due. A coordinator starts no new step, stops at the next clean point and hands over with the skill \`handoff\`, without asking. A direct session writes down where things stand and tells the owner that it is time for a new one. A worker finishes its one step and reports.`
    : `${said} A coordinator brings its status file fully up to date now, without asking, and carries on${now.rounds ? `. At ${HAND_OVER}% it hands over` : ': it may be compacted once, and hands over in the round after that'}. Any other session carries on.` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--show')) {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const last = fs.readdirSync(os.tmpdir()).filter((f) => /^madav-memory-[\w-]+\.json$/.test(f)).map((f) => read(path.join(os.tmpdir(), f)))
      .filter((n) => n.at && path.resolve(n.project ?? '') === root).sort((a, b) => a.at.localeCompare(b.at)).pop();
    console.log(!last ? 'Nothing was measured in this project yet.' : last.blind ? `It could not measure: ${last.blind}.` : `${measured(last)}. Measured ${last.at.slice(0, 16).replace('T', ' ')} UTC.`);
  } else {
    let said = null, event = 'PostToolUse';
    try {
      const call = JSON.parse(fs.readFileSync(0, 'utf8'));
      event = call.hook_event_name ?? event;
      said = answer(call);
    } catch { /* a fault in here never stops anybody */ }
    if (said) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: event, ...said } }));
  }
}
