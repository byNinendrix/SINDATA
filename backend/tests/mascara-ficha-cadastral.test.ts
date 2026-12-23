import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mascararFicha } from '../src/modules/pessoas/mascara-ficha-cadastral';
import { dadosFichaCadastral } from '../src/modules/pessoas/dados-ficha-cadastral';
import type { PessoaFicha, VinculoFicha, DependenteFicha } from '../src/modules/pessoas/dados-ficha-cadastral';

test('mascara parcialmente dados identificáveis e mantém protegidos os dependentes', () => {
  const pessoa = { cpf: '085.123.456-66', nome: 'Ana Maria Exemplo', nomeSocial: null, pai: 'João Exemplo', mae: 'Maria Exemplo',
    rg: '12.345.678-9', tituloEleitor: '123456789012', telefone: '11987654321', celular: '1133334444',
    endereco: 'Rua Exemplo 123', complemento: 'Sala 3', bairro: 'Centro', cidade: 'Cidade Exemplo', estado: 'SE',
    cep: '12345678', email: 'ana@example.test', nascimento: '15/04/1980', emissaoCarteira: new Date('2020-04-15T00:00:00Z') } as PessoaFicha;
  const vinculos = [{ matricula: '12345678', sindicalizacao: new Date('2021-03-10T00:00:00Z'), empresa: 'Ente', predio: 'Escola' }] as VinculoFicha[];
  const dependentes = [{ nome: 'Filho Exemplo', sexo: 'M', nascimento: '01/01/2010', parentesco: 'Filho' }] as DependenteFicha[];
  const r = mascararFicha(pessoa, vinculos, dependentes);
  assert.equal(r.pessoa.cpf, '085.XXX.XXX-66');
  assert.equal(r.pessoa.nome, 'Ana *** ***');
  assert.equal(r.pessoa.rg, 'XX.XXX.XX8-9');
  assert.equal(r.pessoa.telefone, '(11) XXXXX-XX21');
  assert.equal(r.pessoa.celular, '(11) XXXX-XX44');
  assert.equal(r.pessoa.cep, '123XX-XXX');
  assert.equal(r.pessoa.email, 'a***@e***');
  assert.equal(r.pessoa.nascimento, '**/**/1980');
  assert.equal(r.pessoa.emissaoCarteira, '**/**/2020');
  assert.equal(r.vinculos[0].matricula, 'XXXXXX78');
  assert.equal(r.vinculos[0].sindicalizacao, '**/**/2021');
  assert.equal(r.vinculos[0].empresa, 'Ente');
  const ficha = dadosFichaCadastral(r.pessoa, r.vinculos, r.dependentes, null, null, null);
  assert.equal(ficha.secoes[0].campos.find(c => c.titulo === 'Emissão da carteira')?.valor, '**/**/2020');
  assert.equal(ficha.secoes[0].campos.find(c => c.titulo === 'Autoriza e-mail')?.valor, 'Dados protegidos');
  assert.equal(ficha.vinculos[0].find(c => c.titulo === 'Sindicalização')?.valor, '**/**/2021');
  assert.ok(Object.values(r.dependentes[0]).every(campo => campo === 'Dados protegidos'));
  assert.equal(pessoa.cpf, '085.123.456-66');
  for (const original of [pessoa.cpf, pessoa.rg, pessoa.telefone, pessoa.email, dependentes[0].nome]) assert.ok(!JSON.stringify(r).includes(original!));
});

test('não expõe dados curtos, incompletos ou ausentes por engano', () => {
  const p = { cpf: '123', nome: 'Ana', nomeSocial: null, rg: '12', telefone: '123', email: 'x', cep: '12', nascimento: 'incompleta' } as PessoaFicha;
  const r = mascararFicha(p, [], []);
  assert.equal(r.pessoa.cpf, 'Dados protegidos');
  assert.equal(r.pessoa.nome, 'A***');
  assert.equal(r.pessoa.rg, 'Dados protegidos');
  assert.equal(r.pessoa.telefone, 'Dados protegidos');
  assert.equal(r.pessoa.email, 'Dados protegidos');
  assert.equal(r.pessoa.cep, 'Dados protegidos');
  assert.equal(r.pessoa.nascimento, 'Dados protegidos');
  assert.equal(r.pessoa.nomeSocial, null);
});
