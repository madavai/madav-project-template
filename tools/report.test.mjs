// The status report: it says what the project has written down, it can never be behind it, and no file brings code into it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { named, names } from './plan.mjs';
import { blocks, gather, makeReport, REPORT, reportProblems } from './report.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// The empty form of a blueprint, of these tests' own: a real project's is filled in, so it is never read here.
// That the template's own is this form, still blank, is held by tools/onboarding-kit.test.mjs.
const BLUEPRINT = ['# Blueprint\n\n> Six chapters.\n', ...[['What it is'], ['Finished when', 'It is finished when', 'Not in this version'], ['How it works', 'The main parts', 'What is always true'], ['Decisions'], ['The plan'], ['Open questions']]
  .map(([name, ...parts], k) => `## ${k + 1}. ${name}\n\n> **What it is about.** Words.\n> **Write here.** Words.\n> **Not here.** Words.\n${k === 0 ? '\n(not answered yet)\n' : k > 2 ? '\nKept in `docs/decisions.md`.\n' : ''}${parts.map((p) => `\n### ${p}\n\n(not answered yet)\n`).join('')}`)].join('\n');
// The template's blueprint with an answer under one of its headings.
const fill = (heading, words, text = BLUEPRINT) => text.replace(new RegExp(`(^${heading}\\n[\\s\\S]*?)\\(not answered yet\\)`, 'm'), (_, a) => a + words);
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const step = (n, title, state, when, { open = 'None.', agreed = state !== 'Wish', what = 'It is there.' } = {}) => `# ${n}. ${title}\n\n- State: ${state}\n- When: ${when}\n${agreed ? '- Agreed: 2 March 2026, "yes"\n' : ''}\n## What we agreed\n\n${what}\n\n## Good looks like\n\nI press it.\n\n## Tried\n\nThe reviewer pressed it.\n\n### Still open\n\n${open}\n`;
function project(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'report-'));
  made.push(root);
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), t); };
  Object.entries({ 'CLAUDE.md': '@AGENTS.md\n\n# Recipe app\n', 'docs/plan/.gitkeep': '', 'docs/blueprint.md': BLUEPRINT, 'docs/status.md': '# Status\n\n## Waiting for the owner\n\n(nothing)\n', ...files }).forEach(([f, t]) => put(f, t));
  return { root, put, page: () => fs.readFileSync(path.join(root, REPORT), 'utf8') };
}
const data = (page) => JSON.parse(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(page)[1]);
const R = 'docs/plan/';

test('a change of a step, the status, a decision or a page makes the report behind, until it is made anew', () => {
  const p = project();
  assert.deepEqual(reportProblems(p.root), [], 'nothing is asked for yet, so no report is owed');
  p.put(`${R}001-search.md`, step(1, 'Search', 'Building', 'Now'));
  assert.match(reportProblems(p.root)[0], /status-report\.html is missing/);
  makeReport(p.root);
  assert.deepEqual(reportProblems(p.root), []);
  for (const [f, t] of [[`${R}001-search.md`, step(1, 'Search', 'Done', 'Now')], ['docs/status.md', '# Status\n\n## Waiting for the owner\n\n- Is the name right?\n'],
    ['docs/decisions.md', '# Decisions\n\n1. 3 March 2026: no account is needed.\n'], ['docs/pages/colours.md', '# The colours\n\nWhat each one says.\n\n## Blue\n\nChosen.\n'], ['docs/blueprint.md', fill('### It is finished when', '- I find a recipe.')]]) {
    p.put(f, t);
    assert.match(reportProblems(p.root)[0] ?? '', /is behind what the project says/, f);
    makeReport(p.root);
    assert.deepEqual(reportProblems(p.root), [], f);
  }
  fs.writeFileSync(path.join(p.root, REPORT), p.page().replace('no account is needed', 'an account is needed'));
  assert.match(reportProblems(p.root)[0], /is behind/, 'words typed into the report by hand are caught');
});

test('the blueprint: six chapters, each with its guide, and every answer on the page', () => {
  let text = fill('## 1. What it is', 'A shop.\n\n**Who uses it:** a baker.');
  text = fill('### It is finished when', '- I sell a cake.\n- I see what I sold.', text);
  text = fill('### Not in this version', 'No delivery.', text);
  text = fill('### The main parts', '- **The shop**: sells.', text);
  text = fill('### What is always true', '1. No password is shown.', text);
  const p = project({ 'docs/blueprint.md': text, [`${R}001-a.md`]: step(1, 'Search', 'Done', 'Now').replace('- When', '- Stage: 1. The shop\n- When'), [`${R}002-b.md`]: step(2, 'Print', 'Wish', 'Later') });
  const d = gather(p.root);
  assert.deepEqual(d.guide.map((g) => g.map(([t]) => t).join()), Array(6).fill('What it is about,Write here,Not here'));
  assert.match(d.what, /<p>A shop\.<\/p><p><b>Who uses it:<\/b> a baker\.<\/p>/);
  assert.deepEqual([d.finish, d.without, d.always], [['I sell a cake.', 'I see what I sold.'], ['No delivery.'], ['No password is shown.']]);
  assert.match(d.parts, /<b>The shop<\/b>: sells/);
  assert.deepEqual(d.stages, [{ n: 1, name: 'The shop', steps: [1] }, { n: null, name: '', steps: [2] }]);
  const blank = gather(project().root);
  assert.deepEqual([blank.what, blank.finish, blank.without, blank.parts, blank.always], ['', [], [], '', []], 'a hint or a guide is never an answer');
});

test('these tests hold in a project whose blueprint is filled in', { skip: Boolean(process.env.FILLED_IN) }, () => {
  const p = project();
  fs.cpSync(HERE, path.join(p.root, 'tools'), { recursive: true, filter: (f) => !/starters/.test(f) });
  fs.writeFileSync(path.join(p.root, 'docs/blueprint.md'), BLUEPRINT.replaceAll('(not answered yet)', '- One.\n\n> It must be quick.\n\nKept simple.\n\n#### Detail\n\n| A | B |\n|---|---|\n| c | d |'));
  const env = { ...process.env, FILLED_IN: '1' };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--test', path.join(p.root, 'tools', 'report.test.mjs')], { cwd: p.root, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stdout.split('\n').filter((l) => /not ok|✖/.test(l)).join('\n'));
});

test('a blueprint in a form of its own is refused, and so is what stands in the wrong chapter', () => {
  const wrong = (text) => { const p = project({ 'docs/blueprint.md': text }); return reportProblems(p.root).join('\n'); };
  assert.equal(wrong(BLUEPRINT), '');
  assert.match(wrong(`${BLUEPRINT}\n## 7. Budget\n`), /these six chapters and no other/);
  assert.match(wrong(BLUEPRINT.replace('### Not in this version', '### Left out')), /chapter 2, .*"### Not in this version" is missing/);
  assert.match(wrong(BLUEPRINT.replace('### It is finished when', 'I can cook.\n\n### It is finished when')), /words stand above "### It is finished when"/);
  assert.match(wrong(BLUEPRINT.replace('## 4. Decisions', '### Budget\n\n100\n\n## 4. Decisions')), /"### Budget" is a part of its own making/);
  assert.match(wrong(BLUEPRINT.replace('## 1. What it is', 'A shop.\n\n## 1. What it is')), /words stand above chapter 1/);
  assert.match(wrong(BLUEPRINT.replace(/^> \*\*Write here.*\n/m, '')), /chapter 1, .*its three lines/);
  assert.match(wrong(BLUEPRINT.replace('Kept in `docs/decisions.md`', 'We take blue.\n\nKept in `docs/decisions.md`')), /chapter 4, Decisions: nothing is written here/);
  const p = project(); fs.rmSync(path.join(p.root, 'docs/blueprint.md'));
  assert.match(reportProblems(p.root)[0], /blueprint\.md is missing/);
});

test('what waits for the owner: open questions, steps to start, steps to approve, and the choices of the status file', () => {
  const p = project({
    [`${R}001-a.md`]: step(1, 'Search', 'Wish', 'Now', { open: '- By name, or by what is in it?' }),
    [`${R}002-b.md`]: step(2, 'Print', 'Wish', 'Next', { agreed: true }),
    [`${R}003-c.md`]: step(3, 'Share', 'Done', 'Now'),
    [`${R}004-d.md`]: step(4, 'Stars', 'Wish', 'Later', { open: '- How many?' }),
    'docs/status.md': '# Status\n\n## In one line\n\nThe first version is\nnearly there.\n\n## Waiting for the owner\n\n- Is the name right?\n\n### Go live now?\n\nReal people will see it.\n\n- **Wait a week** (recommended). For: one more test. Against: people wait.\n- **Go live now**. For: they have it\n  today. Against: a fault is seen by all.\n\n## Questions\n\n- not this one\n',
    'docs/status-shop.md': '# Status\n\n## Waiting for the owner\n\nWhich colour has the shop?\n',
  });
  const d = gather(p.root);
  assert.equal(d.line, 'The first version is nearly there.');
  assert.deepEqual(d.waits.map((w) => w.t), ['Which colour has the shop?', 'Is the name right?', 'Go live now?', 'A question about step 1: Search', 'Start step 2: Print', 'Approve step 3: Share']);
  const live = d.waits[2];
  assert.deepEqual(live.o.map((o) => [o.t, o.rec, o.pro, o.con]), [['Wait a week', true, 'one more test.', 'people wait.'], ['Go live now', false, 'they have it today.', 'a fault is seen by all.']]);
  assert.equal(live.o[1].say, 'Go live now: Go live now.');
  assert.equal(d.waits[4].say, 'Start building step 2.');
  assert.equal(d.waits[5].say, 'Approved: step 3.');
});

test('the score of each day is kept in the report itself, one a day, also when two branches both changed it', () => {
  const p = project({ [`${R}001-a.md`]: step(1, 'Search', 'Building', 'Now'), [`${R}002-b.md`]: step(2, 'Print', 'Dropped', 'Later') });
  const on = (day) => new Date(`2026-03-0${day}T10:00:00Z`);
  makeReport(p.root, on(1));
  makeReport(p.root, on(2));
  p.put(`${R}001-a.md`, step(1, 'Search', 'Done', 'Now'));
  makeReport(p.root, on(2));
  assert.deepEqual(data(p.page()).history, [{ day: '2026-03-01', done: 0, all: 1 }, { day: '2026-03-02', done: 1, all: 1 }]);
  assert.equal(data(p.page()).asof, '2 March 2026, 10:00 UTC');
  fs.writeFileSync(path.join(p.root, REPORT), `<<<<<<< ours\n${p.page()}=======\n${p.page()}>>>>>>> theirs\n`);
  makeReport(p.root, on(3));
  assert.equal(data(p.page()).history.length, 3);
  assert.deepEqual(reportProblems(p.root), []);
});

test('words of a step or a page never become code, and nothing is loaded from outside', () => {
  const bad = '</script><script>alert(1)</script> <img src=x onerror=alert(1)> [a](javascript:alert(1)) **bold** `<b>`';
  const p = project({ 'CLAUDE.md': '@AGENTS.md\n\n# A <b>"shop"</b>\n', [`${R}001-a.md`]: step(1, bad, 'Building', 'Now', { what: bad }), 'docs/pages/x.md': `# ${bad}\n\n${bad}\n\n## ${bad}\n\n> ${bad}\n\n| a |\n|---|\n| ${bad} |\n`, 'docs/decisions.md': `1. 3 March 2026: ${bad}\n`, 'docs/status.md': `## Waiting for the owner\n\n### ${bad}\n\n- **${bad}**. For: ${bad}\n` });
  makeReport(p.root);
  const page = p.page();
  assert.equal(page.match(/<script/g).length, fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8').match(/<script/g).length);
  const d = data(page);
  for (const t of [d.steps[0].what, d.steps[0].t, d.decisions[0].t, d.pages[0].t, d.pages[0].parts[0][1], d.waits[0].t, d.waits[0].o[0].pro]) assert.doesNotMatch(t, /<(script|img)|href="javascript/);
  assert.match(d.steps[0].what, /<b>bold<\/b> <code>&lt;b&gt;<\/code>/);
  assert.deepEqual(page.replace(/<!--[\s\S]*?-->/g, '').match(/(?:src|href)="https?:|url\("?https?:|@import/g) ?? [], []);
  for (const s of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(s[1]);
});

test('a page to read: an answer, steps to press, a table, and two ways side by side', () => {
  assert.match(blocks('> The answer.'), /at-card accent"><p>The answer/);
  assert.match(blocks('1. **One.** a\n2. **Two.** b\n3. **Three.** c'), /data-steps="\[\[&quot;One&quot;,&quot;a&quot;\]/);
  assert.match(blocks('1. a\n2. b'), /<ol><li>a<\/li><li>b<\/li><\/ol>/);
  assert.match(blocks('| A | B |\n|---|---|\n| 1 | 2 |'), /<th>A<\/th><th>B<\/th>.*<td class="wrap">1<\/td><td class="wrap">2<\/td>/);
  const two = blocks('### Now (recommended)\n\n- For: quick\n- Against: dear\n\n### Later\n\n- For: cheap');
  assert.match(two, /^<div class="doc-two"><article/); assert.equal(two.match(/<article/g).length, 2); assert.equal(two.match(/Recommended/g).length, 1);
  const p = project({ 'docs/pages/My page.md': '# x\n', 'docs/pages/none.md': 'x\n' });
  assert.equal(reportProblems(p.root).filter((x) => x.startsWith('docs/pages/')).length, 2);
});

test('a project with a list of its own is left alone, and told so when it asks', () => {
  const p = project();
  fs.rmSync(path.join(p.root, 'docs/plan'), { recursive: true });
  assert.deepEqual(reportProblems(p.root), []);
  fs.cpSync(HERE, path.join(p.root, 'tools'), { recursive: true, filter: (f) => !/starters/.test(f) });
  const r = spawnSync(process.execPath, ['tools/report.mjs'], { cwd: p.root, encoding: 'utf8' });
  assert.equal(r.status, 1); assert.match(r.stderr, /a list|its list/);
});

test('a question on a step for later is on the page too', () => {
  const p = project({ [`${R}001-a.md`]: step(1, 'Stars', 'Wish', 'Later', { open: '- How many?' }), [`${R}002-b.md`]: step(2, 'Print', 'Wish', 'Later') });
  assert.deepEqual(gather(p.root).steps.map((c) => /How many/.test(c.open)), [true, false]);
  assert.match(fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8'), /<h3>For later<\/h3>\$\{rows\(WAITING\)\}/);
});

test('the numbers in a sentence of the page open their steps, and a date is none', () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8');
  const pieces = vm.runInNewContext(`${/^function pieces\(text\) \{.*\}$/m.exec(page)[0]}; pieces`, { D: { names: names() } });
  const of = (t) => [...pieces(t)].filter((b) => typeof b === 'number');
  assert.deepEqual(of('Step 1, 27 December: steps 45, 48 and 7 go on. Step 3. Then step 12!'), [1, 45, 48, 7, 3, 12]);
  for (const t of ['Steps 1 and 2, 27 December 2026: in.', 'step 1 and step 5', 'step 1, 2 and 9 are in', 'Step 2, 3 commits', 'step 1, step 5', 'steps 1, 2, and 3']) assert.deepEqual(of(t), named(t).flat(), t);
  assert.deepEqual(of('step 2.1, step 4a, a step, 5 steps'), []);
  assert.equal([...pieces('After step 3, print.')].join(''), 'After step 3, print.');
  assert.match(page, /function draw\(\) \{.*refs\(\); \}/, 'they are made after every drawing');
});

test('an empty project explains itself, by the names a step really has', () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8'), form = fs.readFileSync(path.join(HERE, 'plan.mjs'), 'utf8');
  const list = (name) => vm.runInNewContext(new RegExp(`^const ${name} = (.*);$`, 'm').exec(page)[1]);
  assert.deepEqual([...list('STEP_HAS')].slice(1).map(([h]) => h).filter((h) => !form.includes(`'${h}'`)), []);
  const chips = vm.runInNewContext(`(${/^const CHIP = (.*);$/m.exec(page)[1]})`), said = Object.values(chips).map(([t]) => t);
  assert.deepEqual([...list('STEP_GOES')].map(([h]) => h).filter((h) => !said.includes(h)), []);
  assert.deepEqual([...list('FOUR_ARE')].map(([h]) => h).join(), [...list('TABS')].map(([, h]) => h).join());
  for (const shown of ['WAITING_IS', 'FOUR_ARE', 'STEP_HAS', 'STEP_GOES']) assert.match(page, new RegExp(`explained\\([^)]*${shown}\\)`), shown);
});

test('a list stays one list when a long line of it is broken in two', () => {
  assert.equal(blocks('1. one row\nthat goes on\n2. two\n   goes on\n3. three\n\nend'), '<div class="at-prose"><ol><li>one row that goes on</li><li>two goes on</li><li>three</li></ol><p>end</p></div>');
  assert.equal(blocks('- one\ngoes on\n- two\n### Next\nwords'), '<div class="at-prose"><ul><li>one goes on</li><li>two</li></ul><h3>Next</h3><p>words</p></div>');
  assert.equal(blocks('- one\n1. first'), '<div class="at-prose"><ul><li>one</li></ul><ol><li>first</li></ol></div>');
});

test('two sentences that stood in two paragraphs keep the space between them', () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8');
  const plain = vm.runInNewContext(/^const plain = (.*);$/m.exec(page)[1]);
  assert.equal(plain('<p>One <b>bold</b>.</p><p>Two.</p>'), 'One bold. Two.');
  assert.equal(plain('Dark <i>mode</i>'), 'Dark mode');
});

test('every picture the page asks for is there', () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8'), there = fs.readFileSync(path.join(HERE, 'report/icons.svg'), 'utf8');
  const asked = [...page.matchAll(/(?:\bic\(|icon: |points\()'([a-z][a-z0-9-]*)'/g), ...page.matchAll(/href="#i-([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.ok(asked.length > 20);
  assert.deepEqual([...new Set(asked)].filter((k) => !there.includes(`id="i-${k}"`)), []);
});

test('the page is made to be read: larger, and as wide as the window', () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8');
  assert.match(page, /:root \{ --text-zoom: 1\.2; \}/, 'every text a fifth larger than on a screen of the app');
  assert.match(page, /\[data-width\] \{ --column: none; --measure: none; /, 'neither the page nor a text ends before the window does');
  assert.ok(page.indexOf('/*THEME*/') < page.indexOf('--text-zoom: 1.2'), 'after the theme, or the theme wins');
  assert.match(page, /dataset\.width = 'wide';/);
  assert.match(page, /@media \(max-width: 912px\) \{\n  \.at-tablewrap \{ overflow-x: auto; \}/, 'a wide table is moved sideways on a phone, never cut');
});

// The download, run for real on a small stand-in for the browser's page.
class El {
  constructor(tag, attrs = {}, kids = []) { Object.assign(this, { tag, attrs, kids, dataset: attrs }); }
  get children() { return this.kids.filter((k) => k instanceof El); }
  get attributes() { return Object.keys(this.attrs).map((name) => ({ name })); }
  removeAttribute(k) { delete this.attrs[k]; }
  set innerHTML(v) { this.kids = v ? [v] : []; }
  replaceChildren(...k) { this.kids = k; }
  cloneNode() { return new El(this.tag, { ...this.attrs }, this.kids.map((k) => (k instanceof El ? k.cloneNode() : k))); }
  matches(s) { return s.split(',').some((one) => { const m = /^\s*(\w+)?(?:#([\w-]+))?(?:\[([\w-]+)(?:="(.*)")?\])?\s*$/.exec(one); return (!m[1] || m[1] === this.tag) && (!m[2] || m[2] === this.attrs.id) && (!m[3] || (m[3] in this.attrs && (m[4] === undefined || m[4] === this.attrs[m[3]]))); }); }
  find(s) { for (const k of this.children) { const hit = k.matches(s) ? k : k.find(s); if (hit) return hit; } return null; }
  get outerHTML() { return `<${this.tag}${Object.entries(this.attrs).map(([k, v]) => ` ${k}="${v}"`).join('')}>${this.kids.map((k) => k.outerHTML ?? k).join('')}</${this.tag}>`; }
}
async function download(claude, { framed = false, name = 'Söhne & "Co"' } = {}) {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8');
  const own = (tag, text, more = {}) => new El(tag, { 'data-own': '', ...more }, [text]);
  const SELF = new El('script', {}, ['the page itself']), icon = new El('button', { id: 'save' });
  const root = new El('html', { lang: 'en', 'data-theme': 'dark', 'data-host': 'x' }, [
    new El('head', {}, [new El('script', {}, ['of the host']), new El('meta', { charset: 'utf-8' }), new El('meta', { name: 'viewport' }), new El('title', {}, ['T']), own('style', 'the look')]),
    new El('body', { class: 'host' }, [own('div', 'icons'), own('div', '', {}), new El('div', { id: 'hostbar' }, ['of the host']), new El('script', { id: 'data' }, ['{"asof":1}']), SELF])]);
  root.kids[1].kids[1].kids = [new El('div', { id: 'body', inert: '' }, ['what the reader opened'])];
  for (const id of ['over', 'toast']) root.kids[1].kids.splice(2, 0, new El('div', { 'data-own': '', id }, ['what the reader opened']));
  const saved = [], said = [];
  const window = claude === undefined ? {} : { claude: { use: async (what) => (what === 'downloads' && claude ? { save: async (q) => { saved.push(q); if (claude !== 'ok') throw { code: claude }; } } : null) } };
  const top = {}, context = { window, self: framed ? {} : top, top, SELF, D: { name, asof: '28 December 2026, 14:38 UTC' }, document: { documentElement: root, createElement: () => ({ click() { saved.push({ filename: this.download, data: this.href }); } }) },
    $: (s, r = root) => (s === '#save' ? icon : r.find(s)), Blob: class { constructor([t]) { this.t = t; } }, URL: { createObjectURL: (b) => b.t, revokeObjectURL() {} }, setTimeout() {}, toast: (t) => said.push(t) };
  root.dataset = { get theme() { return root.attrs['data-theme']; } };
  const code = page.slice(page.indexOf('function whole()'), page.indexOf('function toast(t)')).replace("d.dataset.theme = ", "d.attrs['data-theme'] = ");
  const shown = vm.runInNewContext(`${code}; () => saves`, context);
  const pressed = /else if \(b\.id === 'save'\) (save\(\));/.exec(page)[1];
  await new Promise((r) => setImmediate(r));
  if (shown()) await vm.runInNewContext(`${pressed}`, context);
  return { shown: shown(), icon, saved, said };
}
test('the page can be kept as a file: whole, clean, and only where that is possible', async () => {
  const page = fs.readFileSync(path.join(HERE, 'report/page.html'), 'utf8');
  assert.match(page, /id="save"[^>]*\$\{saves \? '' : 'hidden'\}>\$\{ic\('download'\)\}<\/button><button class="icon-btn round" id="face"/, 'beside the switch for dark and light');
  const alone = await download();
  assert.deepEqual([alone.shown, alone.saved.length, alone.said], [true, 1, ['The page is saved as a file.']]);
  const { filename, data: file } = alone.saved[0];
  assert.equal(filename, 'söhne-co-blueprint-and-status-28-december-2026.html');
  for (const piece of ['<!DOCTYPE html>', 'charset="utf-8"', 'name="viewport"', '<title>T', 'the look', 'icons', '{"asof":1}', 'the page itself', 'data-theme="dark"', 'id="body"', 'id="over"', 'id="toast"']) assert.ok(file.includes(piece), piece);
  assert.doesNotMatch(file, /of the host|hostbar|data-host|class="host"|what the reader opened|inert/);
  const inClaude = await download('ok');
  assert.deepEqual([inClaude.icon.hidden, inClaude.saved[0].filename, inClaude.saved[0].data], [false, filename, file], 'Claude saves the same file');
  assert.deepEqual([(await download(null)).shown, (await download(undefined, { framed: true })).shown], [false, false], 'no icon where it could do nothing');
  assert.deepEqual([(await download('declined')).said, (await download('rate_limited')).said], [[], ['Try again in a moment.']]);
  assert.match((await download('unavailable')).said[0], /cannot be saved here/);
  // Every piece of the page carries the mark that keeps it in the file.
  for (const [tag] of [...page.matchAll(/^<style.*>$/gm), ...page.slice(page.indexOf('<body>')).matchAll(/^<div\b[^>]*>/gm)]) assert.match(tag, /^<\w+ data-own/, tag);
  assert.deepEqual([page.match(/<\/body>/g).length, page.match(/<\/html>/g).length], [1, 1], 'who shows the page may add to its end, never into its code');
});

test('what the owner is brainstorming stands on his page, a subject each, and his page follows it', () => {
  const notes = '# Brainstorm: the engine\n\n- Kind: Brainstorm, open\n\nWhat the engine should do.\n\n## What we think now\n\n- Two colours and a mood.\n';
  const p = project({ [`${R}001-a.md`]: step(1, 'Search', 'Building', 'Now'), 'docs/pages/colours.md': '# The colours\n\nWhat each one says.\n', 'docs/brainstorm/README.md': '# Brainstorm\n\nWhat this folder is.\n', 'docs/brainstorm/engine.md': notes, 'docs/brainstorm/engine/index.html': '<p>a mock</p>' });
  makeReport(p.root);
  const pages = data(p.page()).pages;
  assert.deepEqual(pages.map((x) => [x.id, x.kind, x.t]), [['colours', 'Guide', 'The colours'], ['brainstorm-engine', 'Brainstorm, open', 'Brainstorm: the engine']]);
  assert.equal(pages[1].sub, 'What the engine should do.');
  assert.match(pages[1].parts[0][1], /Two colours and a mood/);
  assert.deepEqual(reportProblems(p.root), []);
  p.put('docs/brainstorm/engine.md', notes.replace('Two colours', 'Three colours'));
  assert.match(reportProblems(p.root)[0], /is behind what the project says/);
  p.put('docs/brainstorm/The Engine.md', notes);
  assert.match(reportProblems(p.root)[0], /docs\/brainstorm\/The Engine\.md: a subject is <name>\.md in small letters/);
  fs.rmSync(path.join(p.root, 'docs/brainstorm/The Engine.md'));
  p.put('docs/brainstorm/colours.md', 'No title.\n');
  assert.match(reportProblems(p.root)[0], /docs\/brainstorm\/colours\.md: its first line must be "# <title>"/);
  fs.rmSync(path.join(p.root, 'docs/brainstorm/colours.md'));
  p.put('docs/brainstorm/old.md/mock.html', '<p>a folder, whatever its name</p>');
  makeReport(p.root);
  assert.deepEqual([reportProblems(p.root), data(p.page()).pages.length], [[], 2]);
});
