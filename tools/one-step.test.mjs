// One worker session, one step: run as the app runs it, in small repositories, with a stand-in for gh.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TOOL = path.join(path.dirname(fileURLToPath(import.meta.url)), 'one-step.mjs');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function session(branch, me = 'session_01Me') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'step-'));
  made.push(root);
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, stdio: 'pipe' });
  git('init', '-q', '-b', 'main'); git('commit', '-q', '--allow-empty', '-m', 'one'); git('checkout', '-q', '-b', branch);
  const bin = path.join(root, '.git', 'bin');
  fs.mkdirSync(bin);
  const gh = (text) => fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\n${text}\n`, { mode: 0o755 });
  gh('echo 0');
  const says = (command) => {
    const r = spawnSync(process.execPath, [TOOL], { input: JSON.stringify({ tool_name: 'Bash', cwd: root, tool_input: { command } }), encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, CLAUDE_CODE_REMOTE_SESSION_ID: me } });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason : null;
  };
  return { root, git, gh, says };
}

test('a worker commits and pushes its one step', () => {
  const s = session('claude/step-basket');
  for (const c of ['git commit -m "one"', 'git push -u origin claude/step-basket', 'npm test']) assert.equal(s.says(c), null, c);
});
test('a second step in the same session is refused', () => {
  const s = session('claude/step-basket');
  s.says('git commit -m one');
  assert.match(s.says('git checkout -b claude/step-pay && git commit -m two'), /one step, claude\/step-basket, and this is work on claude\/step-pay/);
  s.git('checkout', '-q', '-b', 'claude/other');
  assert.match(s.says('git add -A && git commit -m two'), /work on claude\/other/);
  assert.equal(s.says('git log --oneline'), null);
});
test('after the merge the session is finished', () => {
  const s = session('claude/step-basket');
  s.says('git commit -m one');
  s.gh('echo 1');
  assert.match(s.says('git commit -m more'), /is merged.*new worker session/);
});
test('a coordinator and a direct session are never held', () => {
  const s = session('claude/coordinator-2');
  s.says('git commit -m status');
  s.git('checkout', '-q', '-b', 'claude/step-basket');
  s.gh('echo 1');
  assert.equal(s.says('git commit -m "main taken in"'), null);
  const c = session('claude/step-basket', 'cse_01Coord');
  fs.mkdirSync(path.join(c.root, 'docs'));
  fs.writeFileSync(path.join(c.root, 'docs', 'status-app.md'), '## Who coordinates\n\n`session_01Coord`\n\n## Running\n');
  c.says('git commit -m one');
  c.gh('echo 1');
  assert.equal(c.says('git commit -m two'), null);
});
test('a fault never stops anybody', () => {
  const s = session('claude/step-basket');
  s.gh('exit 1');
  assert.equal(s.says('git commit -m one'), null);
  assert.equal(spawnSync(process.execPath, [TOOL], { input: '{oops', encoding: 'utf8' }).stdout, '');
});
