#!/usr/bin/env node
// The Madav House theme in a project. The theme has one home, the repository madavai/madav-house-theme.
// A project with a screen takes a copy in, and never edits it.
//   node tools/theme.mjs --from <a checkout of the home>   take the theme in, or bring a newer one in
//   node tools/theme.mjs --check                           the project's copy is as it was taken in
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// What a project takes: where it is in the home, and where it goes under design/house-theme/.
export const TAKES = [
  ['VERSION.md', 'VERSION.md'],
  ['project/tokens.json', 'tokens.json'],
  ['project/README.md', 'README.md'],
  ['project/fonts', 'fonts'],
  ['project/assets/Logos', 'logos'],
  ['project/brand', 'brand'],
];
export const PLACE = 'design/house-theme';

const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const slashes = (p) => p.split(path.sep).join('/');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// The project's copy against what was taken in: nothing changed, nothing missing, nothing added.
export function themeProblems(root) {
  const place = path.join(root, PLACE);
  const listFile = path.join(place, 'manifest.json');
  if (!fs.existsSync(listFile)) return [];   // this project has not taken the theme in
  let list;
  try { list = JSON.parse(fs.readFileSync(listFile, 'utf8')); } catch { return [`${PLACE}/manifest.json cannot be read`]; }
  const problems = [];
  const have = new Set(walk(place).map((f) => slashes(path.relative(place, f))));
  have.delete('manifest.json');
  for (const [f, want] of Object.entries(list.files || {})) {
    if (!have.has(f)) problems.push(`${PLACE}/${f}: missing. Take the theme in again (the skill update-theme).`);
    else if (sha(path.join(place, f)) !== want) problems.push(`${PLACE}/${f}: changed. The theme's copy is never edited; take it in again (the skill update-theme).`);
    have.delete(f);
  }
  for (const f of have) problems.push(`${PLACE}/${f}: not part of the theme. Nothing is added to the theme's copy.`);
  return problems;
}

function take(root, from) {
  if (!fs.existsSync(path.join(from, 'VERSION.md')) || !fs.existsSync(path.join(from, 'project', 'tokens.json'))) {
    console.error(`${from} is not a checkout of the theme's home, madavai/madav-house-theme`);
    process.exit(1);
  }
  const place = path.join(root, PLACE);
  fs.rmSync(place, { recursive: true, force: true });
  const files = {};
  for (const [src, dst] of TAKES) {
    const s = path.join(from, src);
    if (!fs.existsSync(s)) { console.error(`missing in the theme's home: ${src}`); process.exit(1); }
    const pairs = fs.statSync(s).isDirectory() ? walk(s).map((f) => [f, path.join(dst, path.relative(s, f))]) : [[s, dst]];
    for (const [f, to] of pairs) {
      const out = path.join(place, to);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.copyFileSync(f, out);   // byte for byte
      files[slashes(to)] = sha(out);
    }
  }
  const version = fs.readFileSync(path.join(from, 'VERSION.md'), 'utf8');
  const theme = (/^Theme as of (.+?)\.?$/m.exec(version) || [])[1] || 'unknown';
  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(path.join(place, 'manifest.json'), `${JSON.stringify({ theme, files: sorted }, null, 2)}\n`);
  console.log(`The House theme as of ${theme} is in ${PLACE}: ${Object.keys(files).length} files.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const from = process.argv.indexOf('--from');
  if (from > 0 && process.argv[from + 1]) take(root, path.resolve(process.argv[from + 1]));
  else if (process.argv.includes('--check')) {
    const problems = themeProblems(root);
    if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
    console.log(fs.existsSync(path.join(root, PLACE, 'manifest.json')) ? "The theme's copy is as it was taken in." : 'This project has not taken the theme in.');
  } else {
    console.error('Use: node tools/theme.mjs --from <a checkout of madavai/madav-house-theme>, or --check');
    process.exit(1);
  }
}
