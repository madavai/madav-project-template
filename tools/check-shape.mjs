#!/usr/bin/env node
// The shape check. Instruction files stay small, a rule file names the files it is for,
// and an agent project has its two files. Run it with: node tools/check-shape.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The budgets. A line's length is counted, so a file cannot stay "short" by growing its lines.
export const BUDGET = {
  rulebook: { lines: 120, line: 200 },    // AGENTS.md
  project: { lines: 150, line: 300 },     // CLAUDE.md
  status: { lines: 150, line: 300 },      // the status file CLAUDE.md names
  rule: { bytes: 8 * 1024, line: 300 },   // .claude/rules/**/*.md
  skill: { bytes: 10 * 1024 },            // .claude/skills/*/SKILL.md
};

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

  const status = /^- Status file: `([^`]+)`/m.exec(project);
  if (status && fs.existsSync(at(status[1]))) sized(problems, status[1], read(at(status[1])), BUDGET.status);

  for (const f of walk(at('.claude', 'rules')).filter((p) => p.endsWith('.md'))) {
    const text = read(f);
    sized(problems, rel(f), text, BUDGET.rule);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!front || !/^paths:/m.test(front[1])) problems.push(`${rel(f)}: a rule file names the files it is for, with paths: at its top`);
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
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const problems = shapeProblems(root);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('The shape check passes.');
}
