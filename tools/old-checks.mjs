#!/usr/bin/env node
// The lock on older checks. Who builds the work never decides alone that a check was wrong: a check that was there
// before may be changed, removed or skipped only after somebody who did not build the work has decided it.
// The decision is a comment in the pull request, one line a check:   Check behind: tests/sort.test.ts: <the reason>
// In a session: node tools/old-checks.mjs (says what would be held). On GitHub: with --ci (holds the pull request).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// What is a check: a test file, and the small programs that hold a project to its rules.
const TEST = /(^|\/)(tests?|__tests__|spec|evals)\/|\.(test|spec)\.[\w.]+$|(^|\/)(test_[^/]+|[^/]+_test)\.\w+$/;
const GUARDS = /^(tools\/(old-checks|check-shape|cards|theme)\.mjs|\.github\/workflows\/.+)$/;
const GATE = 'tools/gate.mjs';
// A line that switches a check off, though nothing of it was taken away.
const OFF = /\.(skip|only|todo)\b|\bx(it|test|describe)\(|@(unittest\.)?(skip|expectedFailure)|mark\.(skip|xfail)|\b(skip|todo|only):\s*(true|['"`])|process\.exit\(0\)|sys\.exit\(0\)/;
const NOT_SET_UP = 'Not set up yet. Before anything else';

const git = (root, ...args) => {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const at = (root, commit, file) => git(root, 'show', `${commit}:${file}`);
const commands = (text) => [...(/export const CHECKS = \[([\s\S]*?)\];/.exec(text ?? '')?.[1] ?? '').matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]);
const outside = (text) => (text ?? '').replace(/export const CHECKS = \[[\s\S]*?\];/, '');
const scripts = (text) => { try { return JSON.parse(text).scripts ?? {}; } catch { return {}; } };

// Every older check this work changes: [{ file, what }]. Lines added to a check are welcome, as long as none switches it off.
export function changedChecks(root, base, head = 'HEAD') {
  const from = git(root, 'merge-base', base, head)?.trim();
  if (!from) throw new Error(`The work cannot be compared with ${base}. Fetch it with its history first.`);
  // The set-up of a new project takes the template's own first-day checks away: that is no work on a product.
  if (at(root, from, 'CLAUDE.md')?.includes(NOT_SET_UP) && !at(root, head, 'CLAUDE.md')?.includes(NOT_SET_UP)) return { from, held: [] };
  const held = [];
  const parts = (git(root, 'diff', '--name-status', '-z', '-M100%', from, head) ?? '').split('\0').filter(Boolean);
  for (let i = 0; i < parts.length;) {
    const kind = parts[i][0];
    const file = parts[i + 1];
    i += kind === 'R' || kind === 'C' ? 3 : 2;
    if (kind === 'A' || kind === 'R' || kind === 'C') continue;             // new, or the same check in another place
    if (file === 'package.json' || file.endsWith('/package.json')) {
      const now = scripts(at(root, head, file));
      for (const [name, was] of Object.entries(scripts(at(root, from, file)))) {
        if (/test|check|lint|type/i.test(name) && now[name] !== was) held.push({ file, what: `the command "${name}" ${name in now ? 'is another one now' : 'is gone'}` });
      }
      continue;
    }
    if (file === GATE) {
      const [was, now] = [at(root, from, file), at(root, head, file)];
      const gone = commands(was).filter((c) => !commands(now).includes(c));
      if (gone.length) held.push({ file, what: `it no longer runs: ${gone.join(', ')}` });
      else if (outside(was) !== outside(now)) held.push({ file, what: 'the gate itself is changed' });
      continue;
    }
    if (!TEST.test(file) && !GUARDS.test(file)) continue;
    if (kind === 'D') { held.push({ file, what: 'removed' }); continue; }
    const diff = (git(root, 'diff', '-U0', from, head, '--', file) ?? '').split('\n').filter((l) => /^[+-](?!\+\+ |-- )/.test(l));
    const taken = diff.filter((l) => l[0] === '-' && l.slice(1).trim());
    const off = diff.find((l) => l[0] === '+' && OFF.test(l));
    if (off) held.push({ file, what: `switched off: ${off.slice(1).trim().slice(0, 100)}` });
    else if (taken.length) held.push({ file, what: `${taken.length} of its older lines changed or removed, first: ${taken[0].slice(1).trim().slice(0, 100)}` });
    else if (!diff.length) held.push({ file, what: 'changed (it cannot be compared line by line)' });
  }
  return { from, held };
}

// The decisions in the comments: a check, or a folder that ends with "/", and a reason somebody can read.
export function decisions(comments) {
  return comments.flatMap((text) => [...(text ?? '').matchAll(/^[\s>*-]*Check behind:\s*`?([^\s`:]+)`?\s*:\s*(\S.{9,})$/gim)].map((m) => ({ file: m[1], why: m[2].trim() })));
}
export const undecided = (held, decided) => held.filter((h) => !decided.some((d) => d.file === h.file || (d.file.endsWith('/') && h.file.startsWith(d.file))));

// The older checks, as they were, on the new work: what the one who decides needs to know.
function oldOnNew(root, from, files) {
  const run = commands(at(root, from, GATE));
  if (!run.length) return 'The project names no command for its checks yet, so the older ones were not run.';
  const now = files.map((f) => [f, fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f)) : null]);
  try {
    for (const f of files) {
      fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
      fs.writeFileSync(path.join(root, f), at(root, from, f) ?? '');
    }
    return run.map((c) => {
      const r = spawnSync(c, { cwd: root, shell: true, encoding: 'utf8', timeout: 600000, maxBuffer: 64 * 1024 * 1024 });
      return r.status === 0 ? `As they were, on the new work: right (${c})` : `As they were, on the new work: RED (${c})\n${`${r.stdout}${r.stderr}`.trim().split('\n').slice(-25).join('\n')}`;
    }).join('\n');
  } finally {
    for (const [f, text] of now) if (text === null) fs.rmSync(path.join(root, f), { force: true }); else fs.writeFileSync(path.join(root, f), text);
  }
}

async function comments() {
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const n = event.pull_request?.number;
  if (!n) return null;
  const out = [];
  for (const what of [`issues/${n}/comments`, `pulls/${n}/reviews`]) {
    for (let page = 1; page <= 20; page += 1) {
      const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/${what}?per_page=100&page=${page}`, { headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(`The comments of the pull request could not be read (${r.status}).`);
      const got = await r.json();
      out.push(...got.map((c) => c.body));
      if (got.length < 100) break;
    }
  }
  return out;
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const ci = process.argv.includes('--ci');
  const said = ci ? await comments() : [];
  if (said === null) { console.log('No pull request here: nothing to compare.'); return 0; }
  const { from, held } = changedChecks(root, ci ? `origin/${process.env.GITHUB_BASE_REF}` : 'origin/main');
  const decided = decisions(said);
  const open = undecided(held, decided);
  for (const h of held.filter((x) => !open.includes(x))) console.log(`Decided: ${h.file} (${h.what})`);
  if (!open.length) { console.log(held.length ? 'Every older check that changed was decided.' : 'No older check was changed.'); return 0; }
  const text = `Older checks were changed by the work they check:\n${open.map((h) => `- ${h.file}: ${h.what}`).join('\n')}

Who built the work does not decide this. Put the check back as it was and leave it red.
Then somebody who did not build it (the reviewer; with no reviewer, the owner) looks: is the check behind, or is the work wrong?
If the check is behind, that one writes a comment in the pull request, one line a check, and only then is the check changed:
Check behind: ${open[0].file}: <the reason, in plain words>`;
  if (!ci) { console.log(`${text}\n\n(A decision already in the pull request is not seen from here. GitHub reads it.)`); return 0; }
  console.error(`${text}\n\n${oldOnNew(root, from, [...new Set(open.map((h) => h.file).filter((f) => TEST.test(f)))])}`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = 1; });
}
