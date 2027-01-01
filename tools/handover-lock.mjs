#!/usr/bin/env node
// The handover lock. A new coordinator starts only once the handover is on main (the skill handoff).
// The app runs it before every create_session (.claude/settings.json, PreToolUse) with the call on its input. It answers:
// - nothing, for a worker, a reviewer or another role, and for a coordinator whose handover is done;
// - a refusal that asks for the role, when a start names none, and for a worker's branch, its step and its model, when its start names none;
// - a refusal that names what is missing and prints the skill's own steps;
// - one line that says it could not look, when something in here goes wrong: the start goes through.
// By hand: node tools/handover-lock.mjs --arrive   what a new coordinator compares before it accepts, however it was started.
// "This handover" is told by who signed it, never by a date. It cannot judge whether the lists are complete.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIR, named, notYet } from './plan.mjs';

const SKILL = '.claude/skills/handoff/SKILL.md';
const MAIN = 'refs/remotes/origin/main';
const SHORT = 'The short list of the handover';
const DIRS = ['Decided for the owner since the last handover', 'Faults found since the last handover'];
const SECONDS = 40;   // for everything git does; the app itself stops waiting at the hook's timeout

// Nobody's role is guessed from how a message is worded: every start says it, as a tag or as the first word of its title.
const ROLES = ['worker', 'reviewer', 'capture', 'walkthrough', 'checker', 'brainstorm'];
const TAKES_OVER = /^\W*(?:please |now )?(?:take|taking) over\b/i;
const SAYS_ONE = /^\W*(?:(?:please |now )?(?:take|taking) over\b[^.\n]{0,80}?\bcoordinator\b|you are (?:now )?(?:the |a )?(?:new |next )?coordinator\b(?!['’]s))/i;

function coordinatorStart(call) {
  const prompt = String(call.prompt ?? '');
  const title = String(call.title ?? '');
  const said = [...[call.tags ?? []].flat(), /^\W*([a-z]+)/i.exec(title)?.[1] ?? ''].map((t) => String(t).trim().toLowerCase());
  // A message that opens as a coordinator's is one, whatever its tag says.
  if (!said.includes('coordinator') && !SAYS_ONE.test(prompt)) {
    if (said.includes('worker') && !/claude\/step-[a-z0-9-]+/.test(JSON.stringify(call))) return { noBranch: true };
    if (said.includes('worker')) return { branch: Number(/claude\/step-(\d+)-[a-z0-9]/.exec(JSON.stringify(call))?.[1] ?? NaN), said: named(prompt) };
    return said.some((t) => ROLES.includes(t)) ? null : { noRole: true };
  }
  return { takesOver: TAKES_OVER.test(prompt), page: /docs\/status(?:-[a-z0-9]+)*\.md/.exec(prompt)?.[0] };
}

function gitIn(root) {
  const end = Date.now() + SECONDS * 1000;
  return (args, mayFail = false) => {
    const r = spawnSync('git', ['-c', 'core.quotepath=off', ...args], {
      cwd: root, encoding: 'utf8', timeout: Math.max(1000, end - Date.now()), maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
    });
    if (r.error) throw r.error;
    if (r.status === 0) return r.stdout.replace(/\r\n/g, '\n');
    if (mayFail) return null;
    throw new Error(`git ${args[0]}: ${r.stderr.trim().slice(0, 200)}`);
  };
}

// The words under a heading, to the next heading of its own level or above. Null when it is not there.
function section(text, title) {
  const ls = text.split('\n');
  const at = ls.findIndex((l) => /^#{2,6} /.test(l) && l.replace(/^#+ /, '').trim().toLowerCase() === title.toLowerCase());
  if (at < 0) return null;
  const level = /^#+/.exec(ls[at])[0].length;
  const rest = ls.slice(at + 1);
  const end = rest.findIndex((l) => /^#+ /.test(l) && /^#+/.exec(l)[0].length <= level);
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}

const signed = (text, who) => new RegExp(`handed over by\\W{1,4}${who}\\b`, 'i').test(text);
// A line all in brackets is the page's own hint, never an entry.
const filled = (text) => /\w/.test(text.replace(/^\s*\(.*\)\s*$/gm, ''));

function missingOnPage(git, name, page, me) {
  const out = [];
  let who = /\bsession_\w+/.exec(section(page, 'Who coordinates') ?? '')?.[0];
  if (!who) return [`${name} does not say who coordinates: under "## Who coordinates" stands your session (\`session_...\`).`];
  if (me && me !== who) {
    out.push(`${name} names ${who} as the coordinator, and this session is ${me}: whoever hands over stands there first.`);
    who = me;
  }
  const running = section(page, 'Running');
  if (running === null || !filled(running)) out.push(`Nothing stands under "## Running" on ${name} (write "None." when nothing runs).`);
  const short = section(page, SHORT);
  if (short === null) return [...out, `${name} has no part "## ${SHORT}".`];
  if (!signed(short, who)) out.push(`The short list on ${name} is not of this handover: it does not say "Handed over by \`${who}\`".`);
  const files = [...new Set(short.match(/docs\/history\/handover-[\w.-]+?\.md/g) ?? [])];
  if (!files.length) out.push(`The short list on ${name} names no history file (\`docs/history/handover-<build>-<date>.md\`).`);
  else {
    const texts = files.map((f) => git(['show', `${MAIN}:${f}`], true)).filter((t) => t !== null);
    if (!texts.length) out.push(`The history file ${name} names is not on main: ${files.join(', ')}.`);
    else if (!texts.some((t) => signed(t, who))) out.push(`${files.join(', ')} is not of this handover: it does not say "Handed over by \`${who}\`".`);
  }
  for (const h of DIRS) {
    const words = section(short, h);
    if (words === null) out.push(`The short list on ${name} has no heading "### ${h}".`);
    else if (!filled(words)) out.push(`Nothing stands under "### ${h}" on ${name} (write "None." when there is none).`);
  }
  return out;
}

// What this session still holds that main does not. An older version of main's own is no work of this session.
function missingHere(git, name) {
  const kept = [name, 'docs/history', 'docs/blueprint.md', DIR, 'docs/decisions.md', 'docs/adr'];
  const out = [];
  const dirty = git(['status', '--porcelain', '--untracked-files=all', '--', ...kept]).split('\n').filter((l) => l.trim()).map((l) => l.slice(3));
  if (dirty.length) out.push(`Not committed in this session: ${dirty.join(', ')}.`);
  const ahead = git(['diff', '--name-only', '--no-renames', MAIN, 'HEAD', '--', ...kept]).split('\n').filter(Boolean).filter((f) => {
    const blob = git(['rev-parse', '--verify', '--quiet', `HEAD:${f}`], true)?.trim();
    return blob && !git(['log', '-m', '--format=', '--raw', '--no-abbrev', '--no-renames', MAIN, '--', f]).includes(blob);
  });
  if (ahead.length) out.push(`Committed in this session and not on main: ${ahead.join(', ')}. Merge it.`);
  return out;
}

// The plan is followed: a worker builds what a step on main says, only one the owner has made ready, and only when its turn has come.
function stepsRefusal(root, { said, branch }) {
  if (!fs.existsSync(path.join(root, DIR))) return null;
  if (!said.length) return `A worker's start names the step it builds, as "step 12" (${DIR}/). What is not in the plan is put there first (the skill capture-observation).`;
  // What it builds is what stands beside its branch's number, "steps 6 and 1". A step it only speaks of is not started.
  const wanted = said.find((ns) => ns.includes(branch)) ?? said[0];
  const git = gitIn(root);
  git(['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/main:${MAIN}`]);
  // Every step as main has it, by the lines at its top.
  const all = new Map();
  for (const l of git(['grep', '-E', '^- (State|When|Stage|Waits for): ', MAIN, '--', `${DIR}/`], true)?.split('\n') ?? []) {
    const m = /:([^:]*?(\d{3,})-[a-z0-9-]+\.md):- (State|When|Stage|Waits for): (.+)$/.exec(l);
    if (!m) continue;
    const c = all.get(m[1]) ?? all.set(m[1], { number: Number(m[2]), waits: [] }).get(m[1]);
    const key = { State: 'state', When: 'when', Stage: 'stage', 'Waits for': 'waits' }[m[3]];
    if (key === 'waits') { if (!c.waits.length) c.waits = (m[4].match(/\d+/g) ?? []).map(Number); } else c[key] ??= m[4].trim();
  }
  const plan = [...all.values()];
  const out = [];
  // Any other step it speaks of is at least one the owner has agreed to: a wish is built by nobody.
  for (const n of new Set(said.flat())) {
    const c = plan.find((x) => x.number === n);
    if (!wanted.includes(n) && (!c || c.state === 'Wish')) out.push(`It speaks of step ${n}, and that is ${c ? 'a Wish' : 'not on main'}. Is it to be built, it waits for the owner's word; is it not, leave its number out.`);
  }
  for (const n of wanted) {
    const c = plan.find((x) => x.number === n);
    if (!c) out.push(`Step ${n} is not on main.`);
    else if (!['Ready', 'Building'].includes(c.state)) out.push(`Step ${n} is ${c.state}. A step is built once the owner has said "start building" and it is Ready.`);
    else { const why = notYet(plan, c, wanted); if (why) out.push(why); }
  }
  if (!out.length && !wanted.includes(branch)) out.push(`Its branch carries the number of its step: claude/step-${wanted[0]}-<name>.`);
  return out.length ? `This worker cannot start yet. ${out.join(' ')}` : null;
}

function look(root, start) {
  const git = gitIn(root);
  git(['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/main:${MAIN}`]);
  const id = /^(?:cse|session)_(\w+)$/.exec(process.env.CLAUDE_CODE_REMOTE_SESSION_ID ?? '');
  const me = id ? `session_${id[1]}` : '';
  const names = git(['ls-tree', '--name-only', MAIN, 'docs/']).split('\n').filter((f) => /^docs\/status(-[a-z0-9]+)*\.md$/.test(f));
  const pages = new Map(names.map((f) => [f, git(['show', `${MAIN}:${f}`])]));
  const coordinates = (f) => /\bsession_\w+/.exec(section(pages.get(f) ?? '', 'Who coordinates') ?? '')?.[0];
  const name = start.page ?? names.find((f) => me && coordinates(f) === me) ?? (names.length === 1 ? names[0] : null);
  // The first coordinator of a build takes nothing over: nobody stands on its page yet.
  if (!start.takesOver && name && !coordinates(name)) return null;
  let out;
  if (!name) out = [`Its first message does not name its status file (one of: ${names.join(', ') || 'none is on main'}).`];
  else if (!pages.has(name)) out = [`${name} is not on main.`];
  else out = [...missingOnPage(git, name, pages.get(name), me), ...missingHere(git, name)];
  if (!out.length) return null;
  const steps = /^1\. [\s\S]*?(?=^## |(?![\s\S]))/m.exec(fs.readFileSync(path.join(root, SKILL), 'utf8').replace(/\r\n/g, '\n'));
  if (!steps) throw new Error(`no steps in ${SKILL}`);
  return `The handover lock: this starts a new coordinator, and the handover is not on main yet. Missing:\n${out.map((l) => `- ${l}`).join('\n')}\n\n`
    + `The steps (${SKILL}):\n\n${steps[0].trim()}`;
}

// The setting "A worker's model" of CLAUDE.md is the one place that says it: `model` at `effort`, with "or higher" where more is allowed.
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
function modelRefusal(root, call) {
  const page = path.join(root, 'CLAUDE.md');
  const rule = fs.existsSync(page) && /^- A worker's model: (.*)$/m.exec(fs.readFileSync(page, 'utf8').replace(/\r\n/g, '\n'))?.[1];
  const allowed = [...(rule || '').matchAll(/`([^`]+)` at `([a-z]+)`( or higher)?/g)];
  if (!allowed.length) return null;
  const effort = EFFORTS.indexOf(call.effort);
  const fits = allowed.some(([, model, least, more]) => call.model === model && (more ? effort >= EFFORTS.indexOf(least) : call.effort === least));
  return fits ? null : `A worker's start names its model and its effort, as CLAUDE.md allows them. This one: ${call.model || 'no model'}, ${call.effort || 'no effort'}. The rule: ${rule}`;
}

export function answer(raw, root) {
  try {
    const call = JSON.parse(raw);
    if (!String(call.tool_name).endsWith('create_session')) return null;
    const start = coordinatorStart(call.tool_input);
    if (start?.noRole) return { permissionDecision: 'deny', permissionDecisionReason: `This start names no role. Give it one as a tag, or as the first word of its title, and start it again: coordinator, ${ROLES.join(', ')}.` };
    if (start?.noBranch) return { permissionDecision: 'deny', permissionDecisionReason: "A worker's start names its branch, claude/step-<number>-<name>: one session, one step, one branch (tools/one-step.mjs). Name it and start again." };
    if (start?.said) {
      const why = stepsRefusal(root, start) || modelRefusal(root, call.tool_input);
      return why ? { permissionDecision: 'deny', permissionDecisionReason: why } : null;
    }
    const why = start && look(root, start);
    return why ? { permissionDecision: 'deny', permissionDecisionReason: why } : null;
  } catch (e) {
    return { additionalContext: `The handover lock could not look (${String(e.message).split('\n')[0].slice(0, 300)}), so the start was let through: `
      + `if this starts a new coordinator, check the steps of ${SKILL} yourself.` };
  }
}

// What the pages leave out, seen without anybody's word: open pull requests they do not name, and merges after their last change.
export function arrive(root) {
  const git = gitIn(root);
  git(['fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/main:${MAIN}`]);
  const names = git(['ls-tree', '--name-only', MAIN, 'docs/']).split('\n').filter((f) => /^docs\/status(-[a-z0-9]+)*\.md$/.test(f));
  const pages = names.map((f) => git(['show', `${MAIN}:${f}`])).join('\n');
  const out = [];
  const gh = spawnSync('gh', ['api', '--paginate', 'repos/{owner}/{repo}/pulls?state=open&per_page=100', '--jq', '.[] | "\\(.number)\\t\\(.head.ref)\\t\\(.title)"'],
    { cwd: root, encoding: 'utf8', timeout: 60000 });
  if (gh.error || gh.status !== 0) out.push('The open pull requests could not be read: compare them with the status file by hand.');
  else {
    for (const [n, branch, title] of gh.stdout.split('\n').filter(Boolean).map((l) => l.split('\t'))) {
      if (!new RegExp(`#${n}\\b`).test(pages) && !pages.includes(branch)) out.push(`Open and on no status file: #${n} ${title} (${branch}).`);
    }
  }
  const last = git(['log', '-1', '--format=%H', MAIN, '--', ...names]).trim();
  const since = last ? git(['log', '--first-parent', '--format=%h %s', `${last}..${MAIN}`]).split('\n').filter(Boolean) : [];
  if (since.length) out.push(`Merged after the status files last changed (${since.length}): ${since.slice(0, 10).join('; ')}.`);
  return out;
}

if (process.argv[2] === '--arrive') {
  const out = arrive(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(out.length ? `Before you accept, settle these:\n${out.map((l) => `- ${l}`).join('\n')}` : 'Every open pull request stands on a status file, and nothing merged after it.');
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.env.CLAUDE_PROJECT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const said = answer(fs.readFileSync(0, 'utf8'), root);
  if (said) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', ...said } }));
}
