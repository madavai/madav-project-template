#!/usr/bin/env node
// One worker session, one step. The app runs this before every shell command (.claude/settings.json, PreToolUse).
// A worker's branch is claude/step-<name>. The first commit of a session says what it is: on such a branch it is the worker of that
// step, and its later commits and pushes are refused on any other branch, and once that step is merged. A session whose first commit
// stands on another branch (a coordinator, a direct session) is never held, nor is one a status file names as coordinator.
// A fault in here never stops anybody.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STEP = /^claude\/step-[a-z0-9-]+$/;
const run = (cwd, cmd, args, timeout) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout });
  if (r.error || r.status !== 0) throw new Error(`${cmd} ${args[0]}`);
  return r.stdout.trim();
};

export function refusal(command, cwd, me) {
  if (!/\bgit\b[^|;&\n]*\s(?:commit|push)\b/.test(command)) return null;
  const git = (...a) => run(cwd, 'git', a, 10000);
  const note = path.resolve(cwd, git('rev-parse', '--git-path', 'madav-session'));
  const branch = git('symbolic-ref', '--short', 'HEAD');
  const next = /\bgit\s+(?:checkout|switch)\s+(?:-\w+\s+)*([\w./-]+)/.exec(command)?.[1];
  const to = next && STEP.test(next) ? next : branch;
  if (!fs.existsSync(note)) { fs.writeFileSync(note, STEP.test(to) ? to : 'free'); }
  const mine = fs.readFileSync(note, 'utf8').trim();
  if (mine === 'free') return null;
  if (me) {
    const docs = path.join(git('rev-parse', '--show-toplevel'), 'docs');
    const pages = fs.existsSync(docs) ? fs.readdirSync(docs).filter((f) => /^status.*\.md$/.test(f)) : [];
    if (pages.some((f) => (/^## Who coordinates\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(fs.readFileSync(path.join(docs, f), 'utf8'))?.[1] ?? '').includes(me))) return null;
  }
  const end = 'Build nothing more here. Tell the coordinator that this session is finished and that the next step needs a new worker session.';
  if (to !== mine) return `This session is the worker of one step, ${mine}, and this is work on ${to}. ${end}`;
  const merged = run(cwd, 'gh', ['api', `repos/{owner}/{repo}/pulls?state=closed&per_page=100&head={owner}:${mine}`, '--jq', '[.[] | select(.merged_at != null)] | length'], 15000);
  return Number(merged) > 0 ? `The step ${mine} is merged. ${end}` : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let why = null;
  try {
    const call = JSON.parse(fs.readFileSync(0, 'utf8'));
    const id = /^(?:cse|session)_(\w+)$/.exec(process.env.CLAUDE_CODE_REMOTE_SESSION_ID ?? '');
    why = refusal(String(call.tool_input?.command ?? ''), call.cwd || process.env.CLAUDE_PROJECT_DIR, id ? `session_${id[1]}` : '');
  } catch { /* it could not look: the command goes through */ }
  if (why) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } }));
}
