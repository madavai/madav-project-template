import assert from 'node:assert/strict';
import { test } from 'node:test';
import { greeting } from '../src/index.ts';

test('a greeting names the person, and stands without a name', () => {
  assert.equal(greeting(' Asha '), 'Hello, Asha.');
  assert.equal(greeting(''), 'Hello.');
});
