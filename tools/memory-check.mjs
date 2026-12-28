#!/usr/bin/env node
// The memory check. A session is told how full its context window is, so that a coordinator hands over in time (AGENTS.md, "Coordinator").
// The app runs it after every tool (.claude/settings.json, PostToolUse), and before a worker is started (PreToolUse):
// - at 60% the session is told once: the status file is brought up to date;
// - from 70% it is told to hand over, and told again every few points until it does. A new worker is refused; a new coordinator is not.
// - when it cannot read the session's record it says so once, and stops nobody.
// By hand: node tools/memory-check.mjs --show   what it last measured in this project.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WRITE = 60, HAND_OVER = 70;
const AGAIN = 3;
// A model with a window of a million is still compacted near 400,000, unless a session sets it otherwise. What counts is where it is compacted.
const COMPACTED = 400000;
const FIRST = 256 * 1024;

// Where this session is compacted, at the latest.
export function room(call, env = process.env) {
  const size = Number(call.context_window?.context_window_size);
  if (!(size > 0)) throw new Error('the app does not say how large the context window is');
  const said = /^(\d+(?:\.\d+)?)([kKmM]?)$/.exec(String(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW ?? '').trim());
  const set = said ? Math.max(100000, Number(said[1]) * ({ k: 1e3, m: 1e6 }[said[2].toLowerCase()] ?? 1)) : COMPACTED;
  return Math.min(size, set);
}

// What the last answer of this session took, read from the end of its record. Null: nothing was answered since it began or was compacted.
export function used(file) {
  if (!file || !fs.existsSync(file)) throw new Error("this session's record is not where the app says it is");
  const fd = fs.openSync(file, 'r');
  try {
    const { size } = fs.fstatSync(fd);
    for (let part = Math.min(FIRST, size); ; part = Math.min(part * 4, size)) {
      const buffer = Buffer.alloc(part);
      fs.readSync(fd, buffer, 0, part, size - part);
      const lines = buffer.toString('utf8').split('\n');
      if (part < size) lines.shift();   // its beginning is cut off
      for (const line of lines.reverse()) {
        let m;
        try { m = JSON.parse(line); } catch { continue; }
        if (m?.isSidechain) continue;   // a helper's memory is its own
        if (m?.subtype === 'compact_boundary') return null;
        const u = m?.type === 'assistant' && m.message?.usage;
        const sum = u ? ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens'].reduce((n, k) => n + (Number(u[k]) || 0), 0) : 0;
        if (sum > 0) return sum;
      }
      if (part === size) return null;
    }
  } finally { fs.closeSync(fd); }
}

const noteOf = (call) => path.join(os.tmpdir(), `madav-memory-${String(call.session_id ?? 'none').replace(/[^\w-]/g, '')}.json`);
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
const number = (n) => Math.round(n).toLocaleString('en-US');

const isWorker = (t = {}) => t.subagent_type === 'worker' || [t.tags ?? []].flat().some((x) => String(x).trim().toLowerCase() === 'worker') || /^\W*worker\b/i.test(String(t.title ?? ''));

export function answer(call, env = process.env) {
  if (call.agent_id) return null;
  const before = call.hook_event_name === 'PreToolUse';
  if (before && !isWorker(call.tool_input)) return null;
  const note = noteOf(call), was = read(note);
  const keep = (now) => fs.writeFileSync(note, JSON.stringify({ project: env.CLAUDE_PROJECT_DIR ?? call.cwd, at: new Date().toISOString(), ...now }));
  let tokens, window;
  try { window = room(call, env); tokens = used(call.transcript_path); } catch (e) {
    if (before || was.blind) return null;
    keep({ blind: e.message });
    return { additionalContext: `The memory check cannot measure this session: ${e.message}. Tell the owner so in your next message, once. A coordinator watches its context window itself, and hands over by the rule of AGENTS.md.` };
  }
  const full = tokens === null ? 0 : Math.floor((tokens / window) * 100);
  const said = `This session has used ${full}% of its context window (${number(tokens ?? 0)} of ${number(window)} tokens, where it is compacted).`;
  if (before) {
    return full < HAND_OVER ? null : { permissionDecision: 'deny', permissionDecisionReason: `${said} From ${HAND_OVER}% on no new worker is started. Hand over with the skill \`handoff\`: the new coordinator starts this one.` };
  }
  const mark = full >= HAND_OVER ? full - ((full - HAND_OVER) % AGAIN) : full >= WRITE ? WRITE : 0;
  keep({ full, tokens, window, mark });
  if (mark <= (was.mark ?? 0)) return null;
  return { additionalContext: mark < HAND_OVER
    ? `${said} A coordinator brings its status file fully up to date now, without asking, and carries on. At ${HAND_OVER}% it hands over. Any other session carries on.`
    : `${said} A coordinator starts no new step, stops at the next clean point and hands over with the skill \`handoff\`, without asking. A direct session writes down where things stand and tells the owner that it is time for a new one. A worker finishes its one step and reports.` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--show')) {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const last = fs.readdirSync(os.tmpdir()).filter((f) => /^madav-memory-[\w-]+\.json$/.test(f)).map((f) => read(path.join(os.tmpdir(), f)))
      .filter((n) => n.at && path.resolve(n.project ?? '') === root).sort((a, b) => a.at.localeCompare(b.at)).pop();
    console.log(!last ? 'Nothing was measured in this project yet.' : last.blind ? `It could not measure: ${last.blind}.` : `${last.full}% of the context window is used: ${number(last.tokens ?? 0)} of ${number(last.window)} tokens, measured ${last.at.slice(0, 16).replace('T', ' ')} UTC.`);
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
