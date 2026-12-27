#!/usr/bin/env node
// The plan: one small file for each step, docs/plan/<number>-<name>.md. Its number is its name for good.
//   node tools/plan.mjs                    the whole plan, stage by stage, in its order
//   node tools/plan.mjs --next             whose turn it is: what is built next, and what waits for which step
//   node tools/plan.mjs --find "<words>"   the steps that are like it: always before a new one
//   node tools/plan.mjs --new "<title>"    a new step with the next free number
// The shape check calls stepProblems: one place for steps, no number or title twice, and no step built
// before it says what good looks like.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIR = 'docs/plan';
const STATES = ['Wish', 'Ready', 'Building', 'Done', 'Approved', 'Dropped'];
const WHEN = ['Now', 'Next', 'Later'];
// The top says what is built. Under STORY stands how it was agreed: it explains, and nothing is built from it.
const STORY = 'How we got there';
const TOP = ['What we agreed', 'Why you want it', 'Good looks like', 'Ifs and buts', 'Not included'];
const TOLD = ['You asked', 'Agent understood', 'Options and advice', 'Turned down, and why', 'Still open'];
const PARTS = [...TOP, STORY, ...TOLD, 'Reference', 'Tried'];
const mark = (p) => (TOLD.includes(p) ? '###' : '##');
const LIMIT = { lines: 120, line: 300 };
const SMALL = new Set('a an and as at be by can for from has have i in into is it like of on or should so that the their them then there this to want when which with'.split(' '));

const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const same = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = (t) => [...new Set(same(t).split(' ').filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, '')))];
const line = (text, name) => new RegExp(`^- ${name}: (.+)$`, 'm').exec(text)?.[1].trim();

function part(text, title) {
  const ls = text.split('\n');
  const at = ls.indexOf(`${mark(title)} ${title}`);
  if (at < 0) return null;
  const rest = ls.slice(at + 1);
  const end = rest.findIndex((l) => /^##+ /.test(l));
  // A line all in brackets is the step's own hint, never an answer.
  return (end < 0 ? rest : rest.slice(0, end)).filter((l) => !/^\s*\(.*\)\s*$/.test(l)).join('\n').trim();
}

export function steps(root) {
  const dir = path.join(root, DIR);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /^\d{3,}-[a-z0-9-]+\.md$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map((file) => {
    const text = read(path.join(dir, file));
    const head = /^# (\d+)\. (.+)$/m.exec(text);
    return { file, text, number: parseInt(file, 10), said: head ? Number(head[1]) : null, title: head?.[2].trim() ?? '',
      state: line(text, 'State'), when: line(text, 'When'), stage: line(text, 'Stage'), waits: (line(text, 'Waits for') ?? '').match(/\d+/g)?.map(Number) ?? [] };
  });
}

// The order of the plan: stage by stage, by the number written in "- Stage: 1. The shop", and in a stage by the steps' own numbers.
// A step without a stage comes last. A number is given once, by --new, and is never changed or used again.
const stageOf = (c) => { const m = /^(\d+)\. (.+)$/.exec(c.stage ?? ''); return { n: m ? Number(m[1]) : null, name: m?.[2] ?? c.stage ?? '' }; };
const inOrder = (all) => [...all].sort((a, b) => (stageOf(a).n ?? Infinity) - (stageOf(b).n ?? Infinity) || a.number - b.number || 0);
export function stages(all) {
  const out = new Map();
  for (const c of inOrder(all)) {
    if (!out.has(c.stage ?? '')) out.set(c.stage ?? '', { ...stageOf(c), steps: [] });
    out.get(c.stage ?? '').steps.push(c);
  }
  return [...out.values()];
}
const over = (c) => ['Done', 'Approved', 'Dropped'].includes(c?.state);
const waits = (all, c) => (c.waits ?? []).filter((n) => !over(all.find((x) => x.number === n)));
// Whose turn it is: the steps that are Ready and for Now, in the plan's order, without those that wait for another step.
export const turn = (all) => inOrder(all).filter((c) => c.state === 'Ready' && c.when === 'Now' && !waits(all, c).length);
// Why a step may not be started yet, or ''. together: the numbers that start with it.
export function notYet(all, c, together) {
  const first = waits(all, c).filter((n) => !together.includes(n));
  if (first.length) return `Step ${c.number} waits for step ${first.join(' and step ')}.`;
  if (c.state === 'Building') return '';
  if (c.when !== 'Now') return `Step ${c.number} is for ${c.when}. Only what is for Now is built: on the owner's word, write "- When: Now" on it first.`;
  const line = inOrder(all);
  const before = turn(all).filter((x) => !together.includes(x.number) && line.indexOf(x) < line.indexOf(c));
  return before.length ? `Step ${before[0].number} comes before step ${c.number} in the plan. Start it first. If it cannot start yet, write what it waits for on it: "- Waits for: <number>".` : '';
}

// The numbers a text names: "step 12", "steps 1, 2 and 7", "step 1 and step 5". A date or a count behind them is none: "step 1, 27 December", "step 2, 3 commits".
const FIRST = '\\d+(?!\\w|\\.\\d)';
const NEXT = `${FIRST}(?! (?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May(?! [a-z])|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\b)`;
export const names = (word = 'step') => `\\b${word}(?:s ${FIRST}(?:, ${NEXT})*| ${FIRST}(?:, ${NEXT}(?=, \\d|,? and ))*)(?:(?:,? and |, (?=${word}))(?:${word}s? )?${NEXT})*`;
export const named = (text, word) => [...text.matchAll(new RegExp(names(word), 'gi'))].map((m) => m[0].match(/\d+/g).map(Number));
// A step or a decision that is named by its number is there. What stands in quotes or as code is somebody's words, not a reference.
const NAMES = /^docs\/(status(-[a-z0-9]+)*|decisions|blueprint)\.md$|^docs\/(plan|adr|briefs)\/[^/]+\.md$/;
function wrongNames(root, all, files) {
  const known = { step: new Set(all.map((c) => c.number)), decision: new Set([...(fs.existsSync(path.join(root, 'docs/decisions.md')) ? read(path.join(root, 'docs/decisions.md')) : '').matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]))) };
  const out = [];
  for (const f of files.filter((x) => NAMES.test(x) && fs.existsSync(path.join(root, x)))) {
    const text = read(path.join(root, f)).replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`|"[^"\n]*"|“[^”\n]*”/g, '');
    for (const word of ['step', 'decision']) for (const n of named(text, word).flat()) if (!known[word].has(n)) out.push(`${f}: names ${word} ${n}, and there is none.`);
    // step S4, step 4a, step #7, step-9, step 2.1: a branch's own name (claude/step-12-dark-mode) is none of them.
    for (const m of text.matchAll(/(?<![\w/-])steps?(?:-\d[\w-]*| ?#\d\w*| (?:[a-z]{1,4}-?\d\w*|\d+(?:[a-z]\w*|\.\d+)))/gi)) out.push(`${f}: "${m[0]}" is a number of its own making. A step is named by its number in the plan (${DIR}/).`);
    if (f.startsWith('docs/briefs/') && !all.some((c) => c.file === path.basename(f))) out.push(`${f}: a brief has the name of its step: docs/briefs/<number>-<name>.md, as in ${DIR}/.`);
  }
  // What the status says is running is what the plan says is being built, no more and no less.
  const pages = files.filter((f) => /^docs\/status(-[a-z0-9]+)*\.md$/.test(f) && fs.existsSync(path.join(root, f)));
  const running = new Set(pages.flatMap((f) => named(/^## Running\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(read(path.join(root, f)))?.[1] ?? '').flat()));
  for (const c of pages.length ? all : []) {
    if (c.state === 'Building' && !running.has(c.number)) out.push(`${DIR}/${c.file}: is being built, and no status file names step ${c.number} under "## Running"`);
    if (c.state !== 'Building' && running.has(c.number)) out.push(`The status says step ${c.number} is running, and ${DIR}/${c.file} says it is ${c.state}. Bring the two in step.`);
  }
  return [...new Set(out)];
}

// files: the project's own files, or null outside a git checkout.
export function stepProblems(root, files) {
  if (!fs.existsSync(path.join(root, DIR))) return [];   // a project that keeps its plan another way
  const out = [];
  const all = steps(root);
  const known = new Set(all.map((c) => c.file));
  for (const f of fs.readdirSync(path.join(root, DIR))) {
    if (!known.has(f) && f !== '.gitkeep') out.push(`${DIR}/${f}: only steps stand here, named <number>-<name>.md in small letters, as 012-dark-mode.md. A picture or a file goes into docs/materials/.`);
  }
  for (const f of files ?? []) {
    if (!f.endsWith('.md') || f.startsWith(`${DIR}/`) || f.startsWith('.claude/') || !fs.existsSync(path.join(root, f))) continue;
    const text = read(path.join(root, f));
    if (/^## Good looks like$/m.test(text) && /^- State: /m.test(text)) out.push(`${f}: a step outside ${DIR}/. Move it there: steps stand in one place.`);
  }
  out.push(...wrongNames(root, all, files ?? []));
  const seen = new Map();
  for (const c of all) {
    const at = `${DIR}/${c.file}`;
    if (c.said !== c.number) out.push(`${at}: its first line must be "# ${c.number}. <title>"`);
    for (const key of [`number ${c.number}`, `title "${same(c.title)}"`]) {
      if (seen.has(key)) out.push(`${at}: the ${key} is ${seen.get(key)}'s already. One step for one thing.`);
      else seen.set(key, c.file);
    }
    if (!STATES.includes(c.state)) out.push(`${at}: "- State: " is one of ${STATES.join(', ')}`);
    if (c.stage !== undefined && !/^\d+\. \S/.test(c.stage)) out.push(`${at}: "- Stage: " is its number and its name, as "- Stage: 1. The shop"`);
    const twin = all.find((x) => x !== c && stageOf(x).n !== null && stageOf(x).n === stageOf(c).n && x.stage !== c.stage);
    if (twin && twin.number < c.number) out.push(`${at}: stage ${stageOf(c).n} is "${stageOf(twin).name}" on step ${twin.number}. One number, one stage.`);
    for (const n of c.waits) if (n === c.number || !all.some((x) => x.number === n)) out.push(`${at}: waits for step ${n}, and that is no other step of the plan`);
    // One that was done and went back to be mended is Building again: that stops nobody.
    const early = waits(all, c).filter((n) => ['Wish', 'Ready'].includes(all.find((x) => x.number === n)?.state));
    if (c.state === 'Building' && early.length) out.push(`${at}: is being built, and waits for step ${early.join(' and step ')}`);
    if (['Ready', 'Building'].includes(c.state) && c.when === 'Later') out.push(`${at}: is ${c.state} and for Later. Is it built now, write "- When: Now"; comes it after that, "- When: Next".`);
    if (/^- Group: /m.test(c.text)) out.push(`${at}: "- Group: " is "- Stage: " now`);
    if (!WHEN.includes(c.when)) out.push(`${at}: "- When: " is one of ${WHEN.join(', ')}`);
    const missing = PARTS.filter((p) => part(c.text, p) === null);
    if (missing.length) out.push(`${at}: is missing ${missing.map((p) => `"${mark(p)} ${p}"`).join(', ')}`);
    const needs = ['You asked', 'Agent understood'];
    const agreed = ['Ready', 'Building', 'Done', 'Approved'].includes(c.state);
    if (agreed) {
      needs.push('What we agreed', 'Why you want it', 'Good looks like', 'Ifs and buts');
      if (!/^None\.?$/i.test(part(c.text, 'Still open') ?? 'None')) out.push(`${at}: a question is still open, and the step is ${c.state}. Ask the owner; when all is answered write "None." under "### Still open".`);
      if (!/^\d.*["“].+["”]/.test(line(c.text, 'Agreed') ?? '')) out.push(`${at}: nothing is agreed until the owner has said so. Write it: - Agreed: <date>, "<his words>"`);
    }
    if (['Done', 'Approved'].includes(c.state)) needs.push('Tried');
    for (const p of needs) if (part(c.text, p) === '') out.push(`${at}: nothing stands under "${mark(p)} ${p}", and a step that is ${c.state} needs it`);
    if (c.state === 'Approved' && !/^\d.*["“].+["”]/.test(line(c.text, 'Approved') ?? '')) out.push(`${at}: Approved is the owner's word alone. Write it: - Approved: <date>, "<his words>"`);
    const ls = c.text.trimEnd().split('\n');
    if (ls.length > LIMIT.lines) out.push(`${at}: ${ls.length} lines; the budget is ${LIMIT.lines}. It is more than one thing: split it.`);
    if (ls.some((l) => l.length > LIMIT.line)) out.push(`${at}: a line of over ${LIMIT.line} characters. Break it into shorter lines.`);
  }
  return out;
}

// The steps most like some words, the likest first, with the words they share.
export function alike(all, text) {
  const wanted = words(text);
  return all.map((c) => {
    const title = words(c.title);
    const body = words(`${c.title} ${part(c.text, 'What we agreed') ?? ''} ${part(c.text, 'You asked') ?? ''} ${part(c.text, 'Agent understood') ?? ''}`);
    const hit = wanted.filter((w) => body.includes(w));
    return { ...c, hit, score: hit.length + hit.filter((w) => title.includes(w)).length };
  }).filter((c) => c.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
}

function blank(number, title) {
  const hints = {
    'What we agreed': '(what is built, in plain words: read back to the owner, and written as agreed once he has said yes)',
    'Good looks like': '(what the owner does, and what he then sees)',
    'Ifs and buts': '(what if it is empty, wrong, very large, on a phone; "None." when there is none)',
    [STORY]: '(one short line for each point that mattered, "None." where there was none; nothing is built from this part)',
    'You asked': '(the date, then his words as he said them; the newest last, none taken out)',
    'Turned down, and why': '(so that nobody proposes it again)',
    'Still open': '(each question without an answer; "None." when all are answered)',
    Reference: '(files in docs/materials/, and other steps)',
    Tried: '(who tried it, who is not its builder; the date; what was done and seen)',
  };
  const parts = PARTS.map((p) => `${p === STORY ? '---\n\n' : ''}${mark(p)} ${p}\n\n${hints[p] ? `${hints[p]}\n\n` : ''}`);
  return `${`# ${number}. ${title}\n\n- State: Wish\n- When: Later\n\n${parts.join('')}`.trimEnd()}\n`;
}

export { part };   // a step's part, for the owner's page

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [what, ...rest] = process.argv.slice(2);
  const text = rest.join(' ').trim();
  const all = steps(root);
  if (what === '--find' && text) {
    const found = alike(all, text);
    console.log(found.length ? found.map((c) => `${c.number}. ${c.title} (${c.state}; shares: ${c.hit.join(', ')})  ${DIR}/${c.file}`).join('\n') : 'No step shares a word with this. Read the plan too: the same thing may stand there in other words.');
  } else if (what === '--new' && text) {
    const twin = all.find((c) => same(c.title) === same(text));
    if (twin) { console.error(`This is step ${twin.number} already: ${DIR}/${twin.file}`); process.exit(1); }
    const number = Math.max(0, ...all.map((c) => c.number)) + 1;
    const name = text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '') || 'step';
    const file = `${String(number).padStart(3, '0')}-${name}.md`;
    fs.mkdirSync(path.join(root, DIR), { recursive: true });
    fs.writeFileSync(path.join(root, DIR, file), blank(number, text));
    console.log(`Step ${number}: ${DIR}/${file}`);
  } else if (what === '--next') {
    const next = turn(all), later = inOrder(all).filter((c) => c.when === 'Now' && c.state === 'Ready' && !next.includes(c)), after = inOrder(all).filter((c) => c.when === 'Next' && c.state === 'Ready');
    console.log([...all.filter((c) => c.state === 'Building').map((c) => `Being built: step ${c.number}, ${c.title}`), ...next.map((c, i) => `${i ? 'Then' : 'Next'}: step ${c.number}, ${c.title}  ${DIR}/${c.file}`),
      ...later.map((c) => `Waits: step ${c.number}, for step ${waits(all, c).join(' and step ')}`),
      ...(!next.length && after.length ? [`Ready, and for Next: step ${after.map((c) => c.number).join(', step ')}. When their time has come, write "- When: Now" on them.`] : [])].join('\n') || 'No step is Ready for now. Ask the owner about the next stage.');
  } else if (!what) {
    const lines = stages(all).flatMap((s, i) => [`${i ? '\n' : ''}${s.n ? `Stage ${s.n}: ${s.name}` : 'Without a stage'}`, ...s.steps.map((c) => `   Step ${c.number}: ${c.title}: ${c.state}${['Approved', 'Dropped'].includes(c.state) ? '' : `, ${c.when}`}`)]);
    console.log(lines.join('\n') || 'The plan is still empty.');
  } else {
    console.error('node tools/plan.mjs [--next | --find "<words>" | --new "<title>"]');
    process.exit(1);
  }
}
