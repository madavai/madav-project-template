// The lock on older checks, tried on small repositories made for it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { changedChecks, decisions, undecided } from './old-checks.mjs';

const GATE = "export const CHECKS = ['npm test', 'npm run types'];\nconst HOLDS = 2;\n";
const BEFORE = {
  'src/sum.js': 'export const sum = (a, b) => a + b;\n',
  'tests/sum.test.js': "test('two and two', () => equal(sum(2, 2), 4));\ntest('none', () => equal(sum(0, 0), 0));\n",
  'tools/gate.mjs': GATE,
  'package.json': JSON.stringify({ scripts: { test: 'node --test', build: 'tsc' } }),
};

function held(t, after, before = BEFORE) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'old-checks-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', ...args], { cwd: root, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  const put = (files) => {
    for (const [f, text] of Object.entries(files)) {
      if (text === null) { fs.rmSync(path.join(root, f)); continue; }
      fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
      fs.writeFileSync(path.join(root, f), text);
    }
    git('add', '-A'); git('commit', '-qm', 'x', '--allow-empty');
  };
  git('init', '-q', '-b', 'main'); put(before); git('switch', '-qc', 'step'); put(after);
  return changedChecks(root, 'main').held.map((h) => `${h.file}: ${h.what}`);
}
const T = 'tests/sum.test.js';

test('work on the product, a new check and a line more in an old one are free', (t) => {
  assert.deepEqual(held(t, { 'src/sum.js': 'export const sum = (a, b) => b + a;\n', 'tests/more.test.js': 'test.skip()\n', [T]: `${BEFORE[T]}test('more', () => equal(sum(1, 2), 3));\n` }), []);
  assert.deepEqual(held(t, { [T]: null, 'tests/math/sum.test.js': BEFORE[T] }), [], 'the same check in another place');
  assert.deepEqual(held(t, { 'tools/gate.mjs': GATE.replace("'npm test', ", "'npm test', 'npm run lint', ") }), [], 'one command more');
});

test('an older check changed to what the work says, removed or switched off is held', (t) => {
  assert.match(held(t, { [T]: BEFORE[T].replace('2), 4', '2), 5') })[0], /1 of its older lines changed or removed/);
  assert.match(held(t, { [T]: null })[0], /removed/);
  assert.match(held(t, { [T]: `process.exit(0);\n${BEFORE[T]}` })[0], /switched off/);
  assert.match(held(t, { [T]: BEFORE[T].replace("test('none'", "test.skip('none'") })[0], /switched off: test\.skip/);
  assert.match(held(t, { 'app/test_sum.py': '@unittest.skip("later")\ndef test_a(): pass\n' }, { 'app/test_sum.py': 'def test_a(): pass\n' })[0], /switched off/);
});

test('the ways round it are held too', (t) => {
  assert.match(held(t, { 'tools/gate.mjs': "export const CHECKS = ['npm run types'];\nconst HOLDS = 2;\n" })[0], /no longer runs: npm test/);
  assert.match(held(t, { 'tools/gate.mjs': GATE.replace('HOLDS = 2', 'HOLDS = 0') })[0], /the gate itself is changed/);
  assert.match(held(t, { 'package.json': JSON.stringify({ scripts: { test: 'true', build: 'x' } }) })[0], /"test" is another one now/);
  assert.match(held(t, { 'package.json': JSON.stringify({ scripts: { build: 'tsc' } }) })[0], /"test" is gone/);
  const flow = { ...BEFORE, '.github/workflows/checks.yml': 'on: pull_request\n' };
  assert.match(held(t, { '.github/workflows/checks.yml': 'on: workflow_dispatch\n' }, flow)[0], /older lines changed/);
});

test('the set-up of a new project is free, and only that', (t) => {
  const note = '> Not set up yet. Before anything else, run the skill.\n';
  assert.deepEqual(held(t, { 'CLAUDE.md': '# My shop\n', [T]: null }, { ...BEFORE, 'CLAUDE.md': note }), []);
  assert.equal(held(t, { [T]: null }, { ...BEFORE, 'CLAUDE.md': note }).length, 1, 'the template itself is held like any project');
});

test('a decision names the check and says why', () => {
  const h = [{ file: T }, { file: 'tools/theme.mjs' }];
  const left = (...said) => undecided(h, decisions(said)).map((x) => x.file);
  assert.deepEqual(left('Looks good to me. All green.'), [T, 'tools/theme.mjs']);
  assert.deepEqual(left(`Check behind: ${T}`), [T, 'tools/theme.mjs'], 'no reason');
  assert.deepEqual(left(`Check behind: ${T}: ok`), [T, 'tools/theme.mjs'], 'no reason to speak of');
  assert.deepEqual(left(`Two things.\n- Check behind: \`${T}\`: a sum of texts is refused since card 12.\n`), ['tools/theme.mjs']);
  assert.deepEqual(left('Check behind: tools/: the owner said "Update the rules" on 3 March.'), [T]);
});
