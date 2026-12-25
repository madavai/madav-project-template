#!/usr/bin/env node
// Runs Python in the project's own environment (.venv), the same on Windows, macOS and Linux.
// The environment is made on its first use. Use it like python: node tools/python.mjs agent.py --check
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const windows = process.platform === 'win32';
const own = path.join(root, '.venv', windows ? 'Scripts/python.exe' : 'bin/python');

if (!fs.existsSync(own)) {
  const made = (windows ? [['py', '-3'], ['python']] : [['python3'], ['python']])
    .some(([cmd, ...args]) => spawnSync(cmd, [...args, '-m', 'venv', path.join(root, '.venv')], { stdio: 'ignore' }).status === 0);
  if (!made || !fs.existsSync(own)) { console.error('Python 3.10 or newer is needed, and was not found.'); process.exit(1); }
}
const run = spawnSync(own, process.argv.slice(2), { cwd: root, stdio: 'inherit' });
process.exit(run.status ?? 1);
