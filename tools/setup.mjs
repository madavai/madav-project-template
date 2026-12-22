#!/usr/bin/env node
// Start-up. Installs what the project needs when a session starts, and only when its lock files changed.
// It runs by itself (.claude/settings.json), on any account, because it lives in the repository.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The project's install commands, in order. The skill start-project fills this in, for example ['npm ci'].
export const STEPS = [];
// The files that decide whether the steps must run again.
export const WATCH = ['package-lock.json', 'requirements.txt'];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stampFile = path.join(root, '.claude', '.setup-stamp');
if (!STEPS.length) process.exit(0);

const hash = createHash('sha256').update(JSON.stringify(STEPS));
for (const f of WATCH) {
  try { hash.update(fs.readFileSync(path.join(root, f))); } catch { hash.update(`no ${f}`); }
}
const want = hash.digest('hex');
let have = '';
try { have = fs.readFileSync(stampFile, 'utf8'); } catch { /* first run */ }
if (have === want) process.exit(0);

for (const cmd of STEPS) {
  const r = spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) {
    const tail = ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-10).join('\n');
    console.log(`Set-up failed at: ${cmd}\n${tail}`);
    process.exit(0);   // the session still starts, and is told
  }
}
fs.mkdirSync(path.dirname(stampFile), { recursive: true });
fs.writeFileSync(stampFile, want);
console.log("Set-up done: the project's installs are in place.");
