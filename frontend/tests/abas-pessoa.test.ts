import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { proximaAbaPessoa } from '../src/modules/pessoas/abasNavegacao';

test('teclado percorre as abas e retorna null para outras teclas', () => {
  assert.equal(proximaAbaPessoa(0, 10, 'ArrowLeft'), 9);
  assert.equal(proximaAbaPessoa(9, 10, 'ArrowRight'), 0);
  assert.equal(proximaAbaPessoa(4, 10, 'Home'), 0);
  assert.equal(proximaAbaPessoa(4, 10, 'End'), 9);
  assert.equal(proximaAbaPessoa(4, 10, 'Tab'), null);
});
