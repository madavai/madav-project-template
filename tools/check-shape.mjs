#!/usr/bin/env node
// The shape check. Instruction files stay small, a rule file names the files it is for, the project keeps
// to its layout, and an agent project has its two files. Run it with: node tools/check-shape.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stepProblems } from './plan.mjs';
import { reportProblems } from './report.mjs';
import { themeProblems } from './theme.mjs';

// The budgets. A line's length is counted, so a file cannot stay "short" by growing its lines.
export const BUDGET = {
  rulebook: { lines: 120, line: 200 },    // AGENTS.md
  project: { lines: 150, line: 300 },     // CLAUDE.md
  brainstorm: { lines: 150, line: 300 },  // docs/brainstorm/<subject>.md, the notes of one subject
  status: { lines: 150, line: 300 },      // the status file CLAUDE.md names, and docs/status-<build>.md, one a build
  readme: { lines: 80, line: 300 },       // README.md, the page for a person
  decision: { lines: 80, line: 300 },     // docs/adr/*.md, one page a big decision
  rule: { bytes: 8 * 1024, line: 300 },   // .claude/rules/**/*.md
  skill: { bytes: 10 * 1024 },            // .claude/skills/*/SKILL.md
  part: { lines: 60, line: 300 },         // a part's own CLAUDE.md
  code: { files: 100 },                   // the code files of one part, its checks not counted
  load: { bytes: 24 * 1024 },             // all the rule files one file of the project brings with it
};

// Allowed at the top of every repository: what the template brings, and the usual files of a toolchain.
const BASE = new Set([
  '.claude', '.github', '.git', '.gitignore', '.gitattributes', '.editorconfig', '.env.example',
  'AGENTS.md', 'CLAUDE.md', 'README.md', 'LICENSE', 'docs', 'tools', 'design',
  'package.json', 'package-lock.json', 'tsconfig.json', 'requirements.txt', 'pyproject.toml', 'agent.py',
]);

const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const lines = (text) => text.replace(/\n$/, '').split('\n');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

function sized(problems, name, text, budget) {
  const ls = lines(text);
  const bytes = Buffer.byteLength(text);
  if (budget.lines && ls.length > budget.lines) problems.push(`${name}: ${ls.length} lines; the budget is ${budget.lines}`);
  if (budget.bytes && bytes > budget.bytes) problems.push(`${name}: ${bytes} bytes; the budget is ${budget.bytes}`);
  if (budget.line) {
    ls.forEach((l, i) => {
      if (l.length > budget.line) problems.push(`${name}, line ${i + 1}: ${l.length} characters; the budget is ${budget.line}. Break it into shorter lines.`);
    });
  }
}

// The files of the project: what git tracks, and what is new and not ignored. Null outside a git checkout.
function projectFiles(root) {
  const run = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const kept = run('ls-files');
  if (kept.status !== 0) return null;
  const fresh = run('ls-files', '--others', '--exclude-standard');
  return (kept.stdout + (fresh.status === 0 ? fresh.stdout : '')).split('\n').filter(Boolean);
}

// The lines under "## <title>" in CLAUDE.md, up to the next heading of the same level.
function section(text, title) {
  const ls = lines(text);
  const start = ls.indexOf(`## ${title}`);
  if (start < 0) return [];
  const rest = ls.slice(start + 1);
  const end = rest.findIndex((l) => l.startsWith('## '));
  return end < 0 ? rest : rest.slice(0, end);
}

// A paths: pattern as a test: ** crosses folders, * stays inside one.
function matcher(pattern) {
  const body = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '\u0000').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')
    .replace(/\u0000/g, '(?:.*/)?').replace(/\u0001/g, '.*');
  return new RegExp(`^${body}$`);
}

// The parts of the layout: every folder inside `packages/*`, `src/*` and the like.
function partOf(file, holders) {
  const h = holders.find((x) => file.startsWith(`${x}/`));
  const rest = h && file.slice(h.length + 1).split('/');
  return rest && rest.length > 1 ? `${h}/${rest[0]}` : null;
}

// The paths a script brings in from its own project, worked out from where it stands.
function reaches(file, text) {
  const out = new Set();
  const from = /^\s*(?:import|export)\b[^'"`;]*?\bfrom\s*['"](\.{1,2}\/[^'"]*)['"]/gm;
  const whole = /^\s*import\s*['"](\.{1,2}\/[^'"]*)['"]|\b(?:import|require)\(\s*['"](\.{1,2}\/[^'"]*)['"]\s*\)/gm;
  for (const m of [...text.matchAll(from), ...text.matchAll(whole)]) {
    out.add(path.posix.join(path.posix.dirname(file), m[1] ?? m[2]));
  }
  return out;
}

// Each part stays small, keeps its own rules short, and is used by the others only through its front door.
function partProblems(at, files, holders) {
  const problems = [];
  const count = new Map();
  for (const f of files) {
    if (!fs.existsSync(at(f))) continue;
    const part = partOf(f, holders);
    if (part && f === `${part}/CLAUDE.md`) sized(problems, f, read(at(f)), BUDGET.part);
    const check = /(^|\/)tests?\/|\.test\./.test(f);
    if (part && !check && /\.(css|scss|less|tsx?|jsx?|mts|mjs|py|html|vue|svelte)$/.test(f)) count.set(part, (count.get(part) ?? 0) + 1);
    if (/^(tests?|tools)\//.test(f) || !/\.(tsx?|jsx?|mts|mjs)$/.test(f)) continue;
    for (const to of reaches(f, read(at(f)))) {
      const other = partOf(`${to}/`, holders);
      if (!other || other === part || /^(\/(src\/?)?(index(\.\w+)?)?)?$/.test(to.slice(other.length))) continue;
      problems.push(`${f}: reaches into ${other} (${to}). A part is used only through its front door: export what is needed there.`);
    }
  }
  for (const [part, n] of [...count].sort()) {
    if (n > BUDGET.code.files) problems.push(`${part}: ${n} code files; the budget is ${BUDGET.code.files}. Propose to the owner how to split it by subject (the skill add-feature).`);
  }
  return problems;
}

export function shapeProblems(root) {
  const problems = [];
  const at = (...p) => path.join(root, ...p);
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');

  if (!fs.existsSync(at('AGENTS.md'))) problems.push('AGENTS.md is missing');
  else sized(problems, 'AGENTS.md', read(at('AGENTS.md')), BUDGET.rulebook);

  let project = '';
  if (!fs.existsSync(at('CLAUDE.md'))) problems.push('CLAUDE.md is missing');
  else {
    project = read(at('CLAUDE.md'));
    sized(problems, 'CLAUDE.md', project, BUDGET.project);
    if (lines(project).find((l) => l.trim() !== '') !== '@AGENTS.md') problems.push('CLAUDE.md: its first line must be @AGENTS.md');
  }

  // The page for a person: short, and with its three parts.
  if (!fs.existsSync(at('README.md'))) problems.push('README.md is missing: the page that says in plain words what the project is');
  else {
    const page = read(at('README.md'));
    sized(problems, 'README.md', page, BUDGET.readme);
    for (const part of ['What it is', 'How to try it', 'Where things are']) {
      if (!lines(page).includes(`## ${part}`)) problems.push(`README.md: the part "## ${part}" is missing`);
    }
  }

  const status = /^- Status file: `([^`]+)`/m.exec(project);
  const pages = new Set(status && fs.existsSync(at(status[1])) ? [status[1]] : []);
  if (fs.existsSync(at('docs'))) {
    for (const name of fs.readdirSync(at('docs'))) {
      if (/^status.*\.md$/i.test(name)) pages.add(`docs/${name}`);
    }
  }
  for (const page of [...pages].sort()) {
    const text = read(at(page));
    sized(problems, page, text, BUDGET.status);
    if (!/^docs\/status(-[a-z0-9]+)*\.md$/.test(page) && page !== status?.[1]) problems.push(`${page}: a build's status file is docs/status-<build>.md, in small letters`);
    for (const part of ['Which build', 'Who coordinates', 'Running', 'Waiting for the owner']) {
      if (pages.size > 1 && !lines(text).includes(`## ${part}`)) problems.push(`${page}: the part "## ${part}" is missing`);
    }
  }

  // A brainstorm: its notes stay short, and an open one is named in a status file, so that a new session finds it.
  for (const f of fs.existsSync(at('docs/brainstorm')) ? fs.readdirSync(at('docs/brainstorm'), { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.md') && e.name !== 'README.md').map((e) => e.name).sort() : []) {
    const name = `docs/brainstorm/${f}`, text = read(at(name));
    sized(problems, name, text, BUDGET.brainstorm);
    if (/^- Kind: Brainstorm, open\s*$/m.test(text) && ![...pages].some((p) => read(at(p)).includes(name))) problems.push(`${name} is open, and no status file names it: write "Read first: \`${name}\`" under "Who coordinates".`);
  }

  // The decisions: a line each in one list, and a big one's page named there, so that no reason is lost or lies unseen.
  if (fs.existsSync(at('docs/decisions.md'))) {
    const list = read(at('docs/decisions.md'));
    const named = new Set(list.match(/docs\/adr\/[\w.-]+\.md/g) ?? []);
    const pages = fs.existsSync(at('docs/adr')) ? fs.readdirSync(at('docs/adr')).filter((n) => n.endsWith('.md')).map((n) => `docs/adr/${n}`) : [];
    for (const page of pages) {
      sized(problems, page, read(at(page)), BUDGET.decision);
      if (!named.has(page)) problems.push(`${page}: docs/decisions.md does not name it. Its decision gets a line there that ends with this path.`);
    }
    for (const page of named) if (!pages.includes(page)) problems.push(`docs/decisions.md names ${page}, which is not there`);
  }

  // The rule files: each small, each naming the files it is for.
  const rules = [];
  for (const f of walk(at('.claude', 'rules')).filter((p) => p.endsWith('.md'))) {
    const text = read(f);
    sized(problems, rel(f), text, BUDGET.rule);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!front || !/^paths:/m.test(front[1])) {
      problems.push(`${rel(f)}: a rule file names the files it is for, with paths: at its top`);
      continue;
    }
    const after = front[1].slice(front[1].indexOf('paths:') + 6);
    let patterns = [...after.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
    if (!patterns.length) patterns = [...after.matchAll(/^\s*-\s*(\S+)\s*$/gm)].map((m) => m[1]);
    rules.push({ name: rel(f), bytes: Buffer.byteLength(text), tests: patterns.map(matcher) });
  }

  const skills = at('.claude', 'skills');
  if (fs.existsSync(skills)) {
    for (const e of fs.readdirSync(skills, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const f = path.join(skills, e.name, 'SKILL.md');
      if (!fs.existsSync(f)) { problems.push(`${rel(f)} is missing`); continue; }
      const text = read(f);
      sized(problems, rel(f), text, BUDGET.skill);
      const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
      const name = front && /^name: (.+)$/m.exec(front[1]);
      if (!name || name[1].trim() !== e.name) problems.push(`${rel(f)}: its name must be ${e.name}`);
    }
  }

  if (/^- Project type: agent\b/m.test(project)) {
    for (const f of ['agent.py', 'requirements.txt']) {
      if (!fs.existsSync(at(f))) problems.push(`${f} is missing: an agent project has agent.py and requirements.txt at its top`);
    }
  }

  const files = projectFiles(root);

  // The plan: one step a thing, in one place.
  problems.push(...stepProblems(root, files));

  // The page the owner reads says what the project says, or the work is not finished.
  problems.push(...reportProblems(root));

  // What one file brings with it: all the rule files whose paths name it, added up.
  if (files && rules.length) {
    const worst = new Map();
    for (const f of files) {
      const hit = rules.filter((r) => r.tests.some((t) => t.test(f)));
      const total = hit.reduce((sum, r) => sum + r.bytes, 0);
      if (total <= BUDGET.load.bytes) continue;
      const key = hit.map((r) => r.name).join(', ');
      const seen = worst.get(key) || { file: f, total, count: 0 };
      seen.count += 1;
      worst.set(key, seen);
    }
    for (const [key, w] of [...worst].slice(0, 5)) {
      problems.push(`${w.file}${w.count > 1 ? ` and ${w.count - 1} more` : ''}: loads ${w.total} bytes of rules (${key}); the budget is ${BUDGET.load.bytes}. Narrow their paths or split them by subject.`);
    }
  }

  // The layout: nothing new at the top, and every part in its shape.
  const layout = section(project, 'Where things are').map((l) => /^- `([^`]+)`/.exec(l)).filter(Boolean).map((m) => m[1]);
  if (layout.length) {
    const allowed = new Set([...BASE, ...layout.map((p) => p.split('/')[0])]);
    const tops = files ? new Set(files.map((f) => f.split('/')[0])) : new Set(fs.readdirSync(root).filter((n) => n !== 'node_modules' && n !== '.venv'));
    for (const top of [...tops].sort()) {
      if (!allowed.has(top)) problems.push(`${top}: not in the layout. Move it into a part, or add it to "Where things are" in CLAUDE.md on the owner's yes.`);
    }
    const shape = /^- A part's shape: (.+)$/m.exec(project);
    const needs = shape ? [...shape[1].matchAll(/`([^`]+)`/g)].map((m) => m[1].replace(/\/$/, '')) : [];
    const holders = layout.filter((p) => p.endsWith('/*')).map((p) => p.slice(0, -2));
    for (const holder of holders) {
      if (!needs.length || !fs.existsSync(at(holder))) continue;
      for (const e of fs.readdirSync(at(holder), { withFileTypes: true })) {
        if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'node_modules') continue;
        for (const need of needs) {
          if (!fs.existsSync(at(holder, e.name, need))) problems.push(`${holder}/${e.name}: is missing ${need}. Every part has ${needs.join(', ')}.`);
        }
      }
    }
    problems.push(...partProblems(at, files ?? [], holders));
  }

  // The language: a project whose settings say TypeScript has no JavaScript in its product code. The paths on that line are the owner's yes.
  // The set-up file of a tool (babel.config.js) is not product code.
  const language = /^- Language: all product code is TypeScript\b.*$/m.exec(project);
  if (language) {
    const agreed = [...language[0].matchAll(/`([^`]+)`/g)].map((m) => m[1].replace(/^\.\//, '').replace(/\/$/, '')).flatMap((p) => [matcher(p), matcher(`${p}/**`)]);
    const plain = (files ?? []).filter((f) => /\.(js|mjs|cjs|jsx)$/i.test(f) && !/^(tools|docs|design|\.claude|\.github)\//.test(f) && !/\.config\.\w+$/.test(f) && fs.existsSync(at(f)) && !agreed.some((t) => t.test(f)));
    for (const f of plain.slice(0, 10)) problems.push(`${f}: JavaScript in the product code. Write it in TypeScript. If a tool made it, put it in .gitignore. Otherwise ask the owner, and name its path in backticks on the line "Language" in CLAUDE.md.`);
  }

  // The House theme: the project's copy as it was taken in, and no colour written by hand in a screen.
  problems.push(...themeProblems(root));
  const screens = /^- Screens: (.+)$/m.exec(project);
  const where = screens ? [...screens[1].matchAll(/`([^`]+)`/g)].map((m) => matcher(m[1])) : [];
  if (files && where.length) {
    const colour = /(?<![&\w])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\(/;
    const found = [];
    for (const f of files) {
      if (found.length >= 10) break;
      if (f.startsWith('design/house-theme/') || f.includes('.test.')) continue;
      if (!/\.(css|scss|less|tsx|jsx|ts|js|mjs|html|vue|svelte)$/.test(f) || !where.some((t) => t.test(f)) || !fs.existsSync(at(f))) continue;
      lines(read(at(f))).forEach((l, i) => {
        const m = colour.exec(l);
        if (m && found.length < 10) found.push(`${f}, line ${i + 1}: a colour written by hand (${m[0]}). A screen names a value of the House theme.`);
      });
    }
    problems.push(...found);
  }
  return problems;
}

// The known debts: what an older project still owed when it took the template in (tools/shape-debts.json).
// They are let through, and they may only shrink: a new problem fails, and so does a debt that no longer holds.
const DEBTS = 'tools/shape-debts.json';
export function openProblems(root) {
  const all = shapeProblems(root);
  const file = path.join(root, DEBTS);
  if (!fs.existsSync(file)) return all;
  let debts;
  try { debts = JSON.parse(read(file)).debts || []; } catch { return [...all, `${DEBTS} cannot be read`]; }
  const open = all.filter((p) => !debts.includes(p));
  for (const d of debts) {
    if (!all.includes(d)) open.push(`A debt that no longer holds. Remove it from ${DEBTS}, or put the smaller one in its place: ${d}`);
  }
  return open;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  if (process.argv.includes('--record-debts')) {
    // Only for the skill adopt-template, once, when an existing project takes the template in.
    const debts = shapeProblems(root).sort();
    fs.writeFileSync(path.join(root, DEBTS), `${JSON.stringify({ debts }, null, 2)}\n`);
    console.log(`${debts.length} known debts written to ${DEBTS}. They may only shrink.`);
    process.exit(0);
  }
  const problems = openProblems(root);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('The shape check passes.');
}
