import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { codigoDescricao } from '../src/modules/pessoas/codigoDescricao';

test('mostra descrição encontrada e preserva códigos sem correspondência', () => {
  assert.equal(codigoDescricao('M', 'Masculino'), 'M — Masculino');
  assert.equal(codigoDescricao('X', null), 'X');
  assert.equal(codigoDescricao('X', '   '), 'X');
  assert.equal(codigoDescricao(0, null), '0');
  assert.equal(codigoDescricao(null, null), '—');
});
