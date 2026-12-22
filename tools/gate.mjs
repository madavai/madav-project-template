#!/usr/bin/env node
// The gate. A turn may not end as "done" while a check fails.
// It runs when a session is about to stop (.claude/settings.json), and in pull request checks with --ci.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shapeProblems } from './check-shape.mjs';

// The project's fast checks, one command each. The skill start-project fills this in, for example ['npm test'].
export const CHECKS = [];
// How often the gate holds the same failing state back before the session may stop and say that it fails.
const HOLDS = 2;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stateFile = path.join(root, '.claude', '.gate-state.json');

function git(...args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

// What the work looks like now: the commit, the changes on top of it, and the new files.
function fingerprint() {
  const head = git('rev-parse', 'HEAD');
  if (head === null) return String(Date.now());   // not a git checkout: always check
  const hash = createHash('sha256').update(head + (git('status', '--porcelain') ?? '') + (git('diff', 'HEAD') ?? ''));
  for (const f of (git('ls-files', '--others', '--exclude-standard') ?? '').split('\n').filter(Boolean).slice(0, 2000)) {
    try { const s = fs.statSync(path.join(root, f)); hash.update(`${f}:${s.size}:${s.mtimeMs}`); } catch { /* gone */ }
  }
  return hash.digest('hex');
}

function failures() {
  const out = shapeProblems(root);
  for (const cmd of CHECKS) {
    const r = spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8', timeout: 150000, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) {
      const tail = ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-30).join('\n');
      out.push(`The check failed: ${cmd}\n${tail}`);
    }
  }
  return out;
}

if (process.argv.includes('--ci')) {
  const failed = failures();
  if (failed.length) { console.error(failed.join('\n\n')); process.exit(1); }
  console.log('Every check passes.');
  process.exit(0);
}

let state = {};
try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* first run */ }
const now = fingerprint();
if (state.passed === now) process.exit(0);          // nothing changed since the checks last passed

function save(next) {
  try { fs.mkdirSync(path.dirname(stateFile), { recursive: true }); fs.writeFileSync(stateFile, JSON.stringify(next)); } catch { /* cannot write: carry on */ }
}

const failed = failures();
if (!failed.length) { save({ passed: now }); process.exit(0); }

const holds = (state.failed === now ? state.holds || 0 : 0) + 1;
save({ failed: now, holds });
if (holds > HOLDS) process.exit(0);                 // held back enough: the session may stop and report
console.error(`${failed.join('\n\n')}\n\nFix this before you finish. If you cannot, say plainly in your reply that this check fails and why.`);
process.exit(2);
