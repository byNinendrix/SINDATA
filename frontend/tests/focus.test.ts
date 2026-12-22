import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { tabWrapIndex } from '../src/utils/focus';

test('Tab e Shift+Tab retornam ao outro extremo do diálogo', () => {
  assert.equal(tabWrapIndex(3, 2, false), 0);
  assert.equal(tabWrapIndex(3, 0, true), 2);
  assert.equal(tabWrapIndex(3, -1, false), 0);
  assert.equal(tabWrapIndex(3, -1, true), 2);
  assert.equal(tabWrapIndex(3, 1, false), null);
  assert.equal(tabWrapIndex(3, 1, true), null);
  assert.equal(tabWrapIndex(0, -1, false), null);
});
