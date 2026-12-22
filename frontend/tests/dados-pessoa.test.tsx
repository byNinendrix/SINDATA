import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DadosPessoa, type Pessoa } from '../src/modules/pessoas/DadosPessoa';
import { situacaoFiliacao } from '../src/modules/pessoas/situacaoFiliacao';

test('organiza dados de pessoa, preserva códigos e apresenta listas do SGS', () => {
  const pessoa = { cpf: '12345678901', temFoto: false, modeloCarteira: null, banco: '999', bancoDescricao: null,
    estadoCivil: '01', estadoCivilDescricao: 'Exemplo', cep: '12345678', tipoPagamento: 'Deposito',
    autorizaLgpd: null, enviaWhats: false } as Pessoa;
  const html = renderToStaticMarkup(<DadosPessoa pessoa={pessoa} foto={null} filiacoes={[]} />);
  for (const heading of ['Identificação', 'Dados pessoais', 'Documentos', 'Contato', 'Endereço', 'Informações Bancárias', 'Carteira e cadastro', 'Registros LGPD']) assert.ok(html.includes(heading));
  for (const expected of ['999', '01 — Exemplo', '12345-678', 'Depósito Bancário', 'Não']) assert.ok(html.includes(expected));
  const categories = html.match(/<details\b[^>]*>[\s\S]*?<\/details>/g) ?? [];
  assert.equal(categories.length, 7);
  for (const category of categories) {
    assert.doesNotMatch(category, /^<details[^>]*\bopen(?:=|\s|>)/);
    assert.match(category, /<summary\b/);
  }
  assert.ok(categories.find((item) => item.includes('Endereço'))?.includes('12345-678'));
  assert.ok(categories.find((item) => item.includes('Informações Bancárias'))?.includes('999'));
  assert.ok(html.indexOf('Identificação') < html.indexOf('<details'));
  assert.ok(html.indexOf('CPF') < html.indexOf('<details'));
  assert.doesNotMatch(html, /senha|hash/i);
});

test('classifica vínculos com prioridade para filiação ativa e preserva situações desconhecidas', () => {
  assert.equal(situacaoFiliacao([{ associado: -1 }]), 'filiado');
  assert.equal(situacaoFiliacao([{ associado: 0 }, { associado: -1 }]), 'filiado');
  assert.equal(situacaoFiliacao([{ associado: null }, { associado: -1 }]), 'filiado');
  assert.equal(situacaoFiliacao([{ associado: 0 }, { associado: 0 }]), 'desfiliado');
  for (const items of [[], [{ associado: null }], [{ associado: 2 }], [{ associado: 0 }, { associado: null }], [{ associado: 0 }, { associado: 2 }]]) {
    assert.equal(situacaoFiliacao(items), 'indeterminada');
  }
});

test('apresenta indicador identificado e com cor correspondente', () => {
  const pessoa = { cpf: '00000000000', temFoto: false, modeloCarteira: null } as Pessoa;
  for (const [items, texto, cor] of [
    [[{ associado: -1 }], 'FILIADO', 'bg-emerald-100'],
    [[{ associado: 0 }], 'DESFILIADO', 'bg-red-100'],
    [[], 'SITUAÇÃO NÃO DETERMINADA', 'bg-slate-100']
  ] as const) {
    const html = renderToStaticMarkup(<DadosPessoa pessoa={pessoa} foto={null} filiacoes={items} />);
    assert.match(html, /Situação da filiação:/);
    assert.ok(html.includes(texto));
    assert.ok(html.includes(cor));
  }
});
