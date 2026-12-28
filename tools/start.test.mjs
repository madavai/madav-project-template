// The starters: each is laid in a fresh copy of this repository, set up, and its checks run for real.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function copy(remote = 'https://example.test/me/my-shop.git') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'start-'));
  made.push(root);
  const kept = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: HERE, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const f of kept) {
    if (!fs.existsSync(path.join(HERE, f))) continue;
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.copyFileSync(path.join(HERE, f), path.join(root, f));
  }
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['remote', 'add', 'origin', remote], { cwd: root });
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;   // the project's own checks report for themselves
  const run = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', env });
  return { root, run, has: (f) => fs.existsSync(path.join(root, f)), read: (f) => fs.readFileSync(path.join(root, f), 'utf8') };
}

const EXPECTED = {
  small: ['src/index.ts', 'src/greeting/index.ts', 'tests/greeting.test.ts'],
  product: ['packages/core/CLAUDE.md', 'packages/core/src/index.ts', 'apps/main/CLAUDE.md', 'apps/main/src/index.ts', 'docs/reference/README.md'],
  agent: ['agent.py', 'requirements.txt', 'agent/instructions.md', 'agent/skills/what-i-can-do/SKILL.md'],
};
for (const [kind, files] of Object.entries(EXPECTED)) {
  test(`${kind}: it is laid down, it installs, and every check passes`, () => {
    const p = copy();
    const laid = p.run('tools/start.mjs', kind, 'my-shop');
    assert.equal(laid.status, 0, laid.stderr);
    for (const f of files) assert.ok(p.has(f), f);
    assert.match(p.read('README.md'), /^# \(project name\)/);
    for (const f of ['tools/starters', 'tools/start.mjs', 'tools/start.test.mjs', 'tools/onboarding-kit.test.mjs', 'docs/onboarding-kit.html', 'docs/readme', 'docs/.nojekyll']) assert.ok(!p.has(f), `${f} is taken away`);
    assert.equal(p.has('.claude/skills/reference-pages/SKILL.md'), kind === 'product', 'pages of details are for a big project alone');
    assert.match(p.read('CLAUDE.md'), /^- Project type: (small app|product of several parts|agent)$/m);
    assert.equal(spawnSync('grep', ['-rl', '--exclude-dir=.git', '__NAME__', '.'], { cwd: p.root, encoding: 'utf8' }).stdout, '');
    assert.match(p.run('tools/setup.mjs').stdout, /Set-up done/);
    const gate = p.run('tools/gate.mjs', '--ci');
    assert.equal(gate.status, 0, gate.stderr);
    // The picture of this kind of project in the onboarding kit is the project as it really is.
    const kit = fs.readFileSync(path.join(HERE, 'docs/onboarding-kit.html'), 'utf8');
    const rows = JSON.parse(/<script type="application\/json" id="trees">([\s\S]*?)<\/script>/.exec(kit)[1])[kind].flatMap((g) => g[2]);
    for (const [at, , when] of rows) {
      assert.equal(p.has(at), when !== 'later', `the kit shows ${at}`);
      if (at !== 'README.md') assert.equal(fs.existsSync(path.join(HERE, at)), !when, `the kit says when ${at} comes`);
    }
    const kept = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: p.root, encoding: 'utf8' }).stdout.split('\n').filter((f) => f && !/^\.git(ignore|attributes)$|after-compact/.test(f));
    for (const f of kept) assert.ok(rows.some(([at]) => at === f || (at.endsWith('/') && f.startsWith(at))), `the kit leaves out ${f}`);
    if (kind === 'agent') {
      fs.writeFileSync(path.join(p.root, 'agent/skills/what-i-can-do/SKILL.md'), 'no name\n');
    } else {
      const f = path.join(p.root, files.find((x) => x.endsWith('greeting/index.ts')) ?? 'packages/core/src/greeting.ts');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('Hello, ', 'Bye, '));
    }
    assert.equal(p.run('tools/gate.mjs', '--ci').status, 1, 'a fault put in is caught');
    // The rule on the language is written in, and held from the first day.
    assert.equal(/^- Language: .*$/m.exec(p.read('CLAUDE.md'))?.[0],
      kind === 'agent' ? undefined : "- Language: all product code is TypeScript, an agent's is Python. Another one only on the owner's yes: its paths then stand on this line.");
    if (kind !== 'agent') {
      fs.writeFileSync(path.join(p.root, path.dirname(files[1]), 'plain.js'), '');
      assert.match(p.run('tools/check-shape.mjs').stderr, /plain\.js: JavaScript in the product code/);
    }
  });
}

test('it is refused in the template, twice, without a fit name or kind, and over a file already there', () => {
  const refused = (p, args, why) => {
    const before = p.read('CLAUDE.md');
    const r = p.run('tools/start.mjs', ...args);
    assert.equal(r.status, 1); assert.match(r.stderr, why); assert.equal(p.read('CLAUDE.md'), before);
  };
  refused(copy('https://github.com/madavai/madav-project-template.git'), ['small', 'my-shop'], /template itself/);
  const p = copy();
  refused(p, ['huge', 'my-shop'], /Say what is being built/);
  refused(p, ['small', 'My Shop'], /short name in small letters/);
  fs.writeFileSync(path.join(p.root, 'package.json'), '{}');
  refused(p, ['small', 'my-shop'], /never written over: package\.json/);
  assert.ok(!p.has('src'), 'nothing is half laid');
  fs.rmSync(path.join(p.root, 'package.json'));
  fs.writeFileSync(path.join(p.root, 'CLAUDE.md'), p.read('CLAUDE.md').replace('> Not set up yet.', '>'));
  refused(p, ['small', 'my-shop'], /set up already/);
});

test('the short name comes from the project\'s name on GitHub', () => {
  for (const [remote, name] of [['https://github.com/me/My-Shop.git', 'my-shop'], ['git@github.com:me/My_Shop.App.git', 'my-shop-app'], ['https://github.com/me/shop/', 'shop']]) {
    const p = copy(remote);
    assert.equal(p.run('tools/start.mjs', 'small').status, 0, remote);
    assert.equal(JSON.parse(p.read('package.json')).name, name, remote);
  }
  const p = copy('https://github.com/me/2048.git');
  assert.match(p.run('tools/start.mjs', 'small').stderr, /short name in small letters/, 'a name that does not fit is asked for, never made up');
  assert.ok(!p.has('src'));
});

test('a new project asks its owner two questions, and names where the others are settled', () => {
  const said = fs.readFileSync(path.join(HERE, '.claude/skills/start-project/SKILL.md'), 'utf8');
  const asked = said.slice(said.indexOf('## The two questions'), said.indexOf('## Set it up'));
  assert.deepEqual([...asked.matchAll(/^\d+\. \*\*(.+?)\*\*/gm)].map((m) => m[1]), ['What is your first name?', 'What are you building?']);
  const settings = fs.readFileSync(path.join(HERE, 'CLAUDE.md'), 'utf8');
  assert.match(settings, /^- Workers at once: 2\./m);
  assert.match(settings, /^- The link where the owner tries the app: \(nothing to try yet\)$/m);
  assert.match(settings, /What puts it live \(a merge, a command\): nothing yet$/m);
  assert.match(fs.readFileSync(path.join(HERE, '.github/workflows/checks.yml'), 'utf8'), /runs-on: ubuntu-latest/);
  const merge = fs.readFileSync(path.join(HERE, '.claude/skills/merge-and-report/SKILL.md'), 'utf8');
  assert.match(merge, /"nothing yet"/); assert.match(merge, /"\(nothing to try yet\)"/);
});
