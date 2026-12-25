// The parts of a project: small, with short rules of their own, and used only through their front door.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { shapeProblems } from './check-shape.mjs';

const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

// What the shape check says of the parts, in a small project that holds these files.
function says(files, layout = ['packages/*', 'apps/*']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-'));
  made.push(root);
  const write = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
  write('CLAUDE.md', `@AGENTS.md\n\n## Where things are\n\n${layout.map((l) => `- \`${l}\`: a part`).join('\n')}\n`);
  for (const [f, text] of Object.entries(files)) write(f, text);
  execFileSync('git', ['init', '-q'], { cwd: root });
  return shapeProblems(root).filter((p) => /reaches into|code files|packages\/.*CLAUDE\.md|docs\/adr/.test(p));
}
const core = { 'packages/core/src/index.ts': '', 'packages/core/src/inner.ts': '' };

test('a part is used by its name, or through its front door', () => {
  for (const line of ["import { a } from '@p/core';", "import { a } from '../../../packages/core/src/index.ts';", "import { b } from './own.ts';",
    "export const a = 1\nread('../../../packages/core/src/inner.ts')"]) {
    assert.deepEqual(says({ ...core, 'apps/main/src/index.ts': line }), [], line);
  }
});
test('reaching past the front door is refused, however it is written', () => {
  for (const line of ["import { a } from '../../../packages/core/src/inner.ts';", "import {\n  a,\n  b,\n} from '../../../packages/core/src/inner';", "export * from '../../../packages/core/src/inner.ts';",
    "import '../../../packages/core/src/inner.ts';", "const a = await import('../../../packages/core/src/inner.ts');", "const a = require('../../../packages/core/src/inner');"]) {
    const got = says({ ...core, 'apps/main/src/index.ts': line });
    assert.equal(got.length, 1, line);
    assert.match(got[0], /apps\/main\/src\/index\.ts: reaches into packages\/core/);
  }
});
test('the features of a small app are held to it too', () => {
  const files = { 'src/basket/index.ts': '', 'src/basket/sum.ts': '', 'src/index.ts': "import { a } from './basket/index.ts';" };
  assert.deepEqual(says(files, ['src/*']), []);
  assert.equal(says({ ...files, 'src/pay/index.ts': "import { a } from '../basket/sum.ts';" }, ['src/*']).length, 1);
});
test('a part that grows past its budget is said, and its checks are not counted', () => {
  const many = (n, where) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`packages/core/${where}/f${i}.ts`, '']));
  assert.deepEqual(says({ ...many(100, 'src'), ...many(30, 'test') }), []);
  assert.match(says(many(101, 'src'))[0], /packages\/core: 101 code files; the budget is 100/);
});
test("a part's own rules stay short", () => {
  assert.deepEqual(says({ 'packages/core/CLAUDE.md': 'a\n'.repeat(60) }), []);
  assert.match(says({ 'packages/core/CLAUDE.md': 'a\n'.repeat(61) })[0], /61 lines; the budget is 60/);
});
test('a big decision has its page, and the list names it', () => {
  const page = 'docs/adr/0002-rebuild.md';
  const list = `1. A small one.\n2. A big one: \`${page}\`\n`;
  assert.deepEqual(says({ 'docs/decisions.md': '1. A small one.\n' }), []);
  assert.deepEqual(says({ 'docs/decisions.md': list, [page]: '# 2. A big one\n' }), []);
  assert.match(says({ 'docs/decisions.md': '1. A small one.\n', [page]: '# 2\n' })[0], /does not name it/);
  assert.match(says({ 'docs/decisions.md': list })[0], /which is not there/);
  assert.match(says({ 'docs/decisions.md': list, [page]: 'a line\n'.repeat(81) })[0], /81 lines; the budget is 80/);
  assert.deepEqual(says({ [page]: '# A project with a list of its own\n' }), []);
});
