#!/usr/bin/env node
// The owner's requirements: a small card for each, docs/requirements/<number>-<name>.md, and the list made from them, docs/requirements.md.
//   node tools/cards.mjs --find "<words>"   the cards that are like it: always before a new one
//   node tools/cards.mjs --new "<title>"    a new card with the next free number
//   node tools/cards.mjs --write            the list, made anew from the cards
// The shape check calls cardProblems: one place for cards, no number or title twice, a list that is up to date, and no card built
// before it says what good looks like.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIR = 'docs/requirements';
export const LIST = 'docs/requirements.md';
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
  // A line all in brackets is the card's own hint, never an answer.
  return (end < 0 ? rest : rest.slice(0, end)).filter((l) => !/^\s*\(.*\)\s*$/.test(l)).join('\n').trim();
}

export function cards(root) {
  const dir = path.join(root, DIR);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /^\d{3,}-[a-z0-9-]+\.md$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map((file) => {
    const text = read(path.join(dir, file));
    const head = /^# (\d+)\. (.+)$/m.exec(text);
    return { file, text, number: parseInt(file, 10), said: head ? Number(head[1]) : null, title: head?.[2].trim() ?? '',
      state: line(text, 'State'), when: line(text, 'When'), group: line(text, 'Group') };
  });
}

// What needs the owner stands first on the list, then what is being built.
function waiting(all) {
  const open = (c) => !/^(?:None\.?)?$/i.test(part(c.text, 'Still open') ?? '');
  const named = (some) => some.map((c) => `[${c.number}](requirements/${c.file})`).join(', ');
  const wishes = all.filter((c) => c.state === 'Wish');
  const rows = [
    ['A question for you', wishes.filter(open)],
    ['Agreed, and waiting for your "start building"', wishes.filter((c) => !open(c) && line(c.text, 'Agreed'))],
    ['Done, and waiting for your approval', all.filter((c) => c.state === 'Done')],
  ].filter(([, some]) => some.length).map(([what, some]) => `- ${what}: ${named(some)}`);
  const now = all.filter((c) => c.state === 'Building');
  return ['## Waiting for you', '', ...(rows.length ? rows : ['Nothing.']), '', '## Being built now', '', now.length ? named(now) : 'Nothing.', '', '## All cards', ''];
}

export function listText(all) {
  const out = ['# Requirements', '', 'Everything the owner wants, a card each. Made by `node tools/cards.mjs --write`, never typed here.', ''];
  const groups = [...new Set(all.map((c) => c.group ?? ''))].sort((a, b) => a.localeCompare(b, 'en'));
  if (!all.length) out.push('(no card yet)', '');
  else out.push(...waiting(all));
  for (const g of groups) {
    if (g) out.push(`### ${g}`, '');
    for (const c of all.filter((x) => (x.group ?? '') === g)) {
      out.push(`- [${c.number}. ${c.title}](requirements/${c.file}): ${c.state}${['Approved', 'Dropped'].includes(c.state) ? '' : `, ${c.when}`}`);
    }
    out.push('');
  }
  return `${out.join('\n').trimEnd()}\n`;
}

// files: the project's own files, or null outside a git checkout.
export function cardProblems(root, files) {
  if (!fs.existsSync(path.join(root, LIST))) return [];   // a project that keeps its requirements another way
  const out = [];
  const all = cards(root);
  const known = new Set(all.map((c) => c.file));
  for (const f of fs.existsSync(path.join(root, DIR)) ? fs.readdirSync(path.join(root, DIR)) : []) {
    if (!known.has(f) && f !== '.gitkeep') out.push(`${DIR}/${f}: only cards stand here, named <number>-<name>.md in small letters, as 012-dark-mode.md. A picture or a file goes into docs/materials/.`);
  }
  for (const f of files ?? []) {
    if (!f.endsWith('.md') || f.startsWith(`${DIR}/`) || f.startsWith('.claude/') || !fs.existsSync(path.join(root, f))) continue;
    const text = read(path.join(root, f));
    if (/^## Good looks like$/m.test(text) && /^- State: /m.test(text)) out.push(`${f}: a card outside ${DIR}/. Move it there: cards stand in one place.`);
  }
  const seen = new Map();
  for (const c of all) {
    const at = `${DIR}/${c.file}`;
    if (c.said !== c.number) out.push(`${at}: its first line must be "# ${c.number}. <title>"`);
    for (const key of [`number ${c.number}`, `title "${same(c.title)}"`]) {
      if (seen.has(key)) out.push(`${at}: the ${key} is ${seen.get(key)}'s already. One card for one thing.`);
      else seen.set(key, c.file);
    }
    if (!STATES.includes(c.state)) out.push(`${at}: "- State: " is one of ${STATES.join(', ')}`);
    if (!WHEN.includes(c.when)) out.push(`${at}: "- When: " is one of ${WHEN.join(', ')}`);
    const missing = PARTS.filter((p) => part(c.text, p) === null);
    if (missing.length) out.push(`${at}: is missing ${missing.map((p) => `"${mark(p)} ${p}"`).join(', ')}`);
    const needs = ['You asked', 'Agent understood'];
    const agreed = ['Ready', 'Building', 'Done', 'Approved'].includes(c.state);
    if (agreed) {
      needs.push('What we agreed', 'Why you want it', 'Good looks like', 'Ifs and buts');
      if (!/^None\.?$/i.test(part(c.text, 'Still open') ?? 'None')) out.push(`${at}: a question is still open, and the card is ${c.state}. Ask the owner; when all is answered write "None." under "### Still open".`);
      if (!/^\d.*["“].+["”]/.test(line(c.text, 'Agreed') ?? '')) out.push(`${at}: nothing is agreed until the owner has said so. Write it: - Agreed: <date>, "<his words>"`);
    }
    if (['Done', 'Approved'].includes(c.state)) needs.push('Tried');
    for (const p of needs) if (part(c.text, p) === '') out.push(`${at}: nothing stands under "${mark(p)} ${p}", and a card that is ${c.state} needs it`);
    if (c.state === 'Approved' && !/^\d.*["“].+["”]/.test(line(c.text, 'Approved') ?? '')) out.push(`${at}: Approved is the owner's word alone. Write it: - Approved: <date>, "<his words>"`);
    const ls = c.text.trimEnd().split('\n');
    if (ls.length > LIMIT.lines) out.push(`${at}: ${ls.length} lines; the budget is ${LIMIT.lines}. It is more than one thing: split it.`);
    if (ls.some((l) => l.length > LIMIT.line)) out.push(`${at}: a line of over ${LIMIT.line} characters. Break it into shorter lines.`);
  }
  if (!out.length && read(path.join(root, LIST)) !== listText(all)) out.push(`${LIST} is behind its cards: run node tools/cards.mjs --write`);
  return out;
}

// The cards most like some words, the likest first, with the words they share.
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
    Reference: '(files in docs/materials/, and other cards)',
    Tried: '(who tried it, who is not its builder; the date; what was done and seen)',
  };
  const parts = PARTS.map((p) => `${p === STORY ? '---\n\n' : ''}${mark(p)} ${p}\n\n${hints[p] ? `${hints[p]}\n\n` : ''}`);
  return `${`# ${number}. ${title}\n\n- State: Wish\n- When: Later\n\n${parts.join('')}`.trimEnd()}\n`;
}

export { part };   // a card's part, for the status report

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [what, ...rest] = process.argv.slice(2);
  const text = rest.join(' ').trim();
  const all = cards(root);
  if (what === '--find' && text) {
    const found = alike(all, text);
    console.log(found.length ? found.map((c) => `${c.number}. ${c.title} (${c.state}; shares: ${c.hit.join(', ')})  ${DIR}/${c.file}`).join('\n') : 'No card shares a word with this. Read the list too: the same thing may stand there in other words.');
  } else if (what === '--new' && text) {
    const twin = all.find((c) => same(c.title) === same(text));
    if (twin) { console.error(`This is card ${twin.number} already: ${DIR}/${twin.file}`); process.exit(1); }
    const number = Math.max(0, ...all.map((c) => c.number)) + 1;
    const name = text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '') || 'card';
    const file = `${String(number).padStart(3, '0')}-${name}.md`;
    fs.mkdirSync(path.join(root, DIR), { recursive: true });
    fs.writeFileSync(path.join(root, DIR, file), blank(number, text));
    fs.writeFileSync(path.join(root, LIST), listText(cards(root)));
    console.log(`Card ${number}: ${DIR}/${file}`);
  } else if (what === '--write') {
    fs.writeFileSync(path.join(root, LIST), listText(all));
    console.log(`${LIST}: ${all.length} cards.`);
  } else {
    console.error('node tools/cards.mjs --find "<words>" | --new "<title>" | --write');
    process.exit(1);
  }
}
