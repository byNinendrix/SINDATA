import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { descricaoModeloCarteira, modeloCarteiraPessoa } from '../src/modules/pessoas/modeloCarteira';

test('apresenta os códigos do SGS e preserva estados desconhecidos', () => {
  assert.equal(descricaoModeloCarteira(0), 'Professor(a)');
  assert.equal(descricaoModeloCarteira(1), 'Direção/Coordenação');
  assert.equal(descricaoModeloCarteira(null), 'Não informado');
  assert.equal(descricaoModeloCarteira(undefined), 'Não informado');
  assert.equal(descricaoModeloCarteira(99), 'Código não identificado: 99');
});

test('resolve apenas modelos de pessoas confirmados no SGS', () => {
  assert.equal(modeloCarteiraPessoa(0), 'professor');
  assert.equal(modeloCarteiraPessoa(1), 'direcao');
  assert.equal(modeloCarteiraPessoa(null), null);
  assert.equal(modeloCarteiraPessoa(2), null);
});
