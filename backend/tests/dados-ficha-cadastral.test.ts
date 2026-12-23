import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { dadosFichaCadastral, type PessoaFicha, type VinculoFicha } from '../src/modules/pessoas/dados-ficha-cadastral';

test('usa mãe, complemento e prédio próprios e mantém todos os vínculos', () => {
  const p = { nome: 'Nome Exemplo', mae: 'Mãe Exemplo', pai: 'Pai Exemplo', endereco: 'Rua Exemplo', complemento: 'Sala Exemplo' } as PessoaFicha;
  const vinculos = [
    { matricula: '1', empresa: 'Ente Exemplo', predio: 'Prédio Exemplo', associado: -1 },
    { matricula: '2', empresa: null, predio: null, situacao: null, associado: null }
  ] as VinculoFicha[];
  const ficha = dadosFichaCadastral(p, vinculos, [], null, null, null);
  const campos = Object.fromEntries(ficha.secoes[0].campos.map(c => [c.titulo, c.valor]));
  assert.equal(campos['Mãe'], 'Mãe Exemplo');
  assert.equal(campos['Complemento'], 'Sala Exemplo');
  assert.equal(ficha.vinculos.length, 2);
  const primeiro = Object.fromEntries(ficha.vinculos[0].map(c => [c.titulo, c.valor]));
  const segundo = Object.fromEntries(ficha.vinculos[1].map(c => [c.titulo, c.valor]));
  assert.equal(primeiro['Ente público'], 'Ente Exemplo');
  assert.equal(primeiro['Prédio'], 'Prédio Exemplo');
  assert.equal(segundo['Prédio'], 'Não informado');
  assert.equal(segundo['Situação'], 'Não informado');
  assert.equal(segundo['Filiado'], 'Não informado');
});
