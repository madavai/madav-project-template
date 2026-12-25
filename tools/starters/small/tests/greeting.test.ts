import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { greeting } from '../src/greeting/index.ts';

test('a greeting names the person, and stands without a name', () => {
  assert.equal(greeting(' Asha '), 'Hello, Asha.');
  assert.equal(greeting(''), 'Hello.');
});

test('it runs as a person runs it', () => {
  const entry = fileURLToPath(new URL('../src/index.ts', import.meta.url));
  const run = spawnSync(process.execPath, [entry, 'Asha'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), 'Hello, Asha.');
});
