import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ResumoPessoa } from '../src/modules/pessoas/ResumoPessoa';
import type { Pessoa } from '../src/modules/pessoas/DadosPessoa';

test('resumo mantém identificação, ação e situação para zero, um ou vários vínculos', () => {
  const pessoa = { cpf: '00000000000', nome: 'Pessoa Exemplo', nomeSocial: null, modeloCarteira: 0 } as Pessoa;
  for (const [filiacoes, texto, quantidade] of [
    [[], 'SITUAÇÃO NÃO DETERMINADA', '0 vínculos'],
    [[{ associado: 0 }], 'DESFILIADO', '1 vínculo'],
    [[{ associado: 0 }, { associado: -1 }], 'FILIADO', '2 vínculos']
  ] as const) {
    const html = renderToStaticMarkup(<ResumoPessoa pessoa={pessoa} filiacoes={filiacoes} foto={<span>Foto exemplo</span>} onCarteirinha={() => {}} onFicha={() => {}} />);
    for (const valor of ['Pessoa Exemplo', '000.000.000-00', 'Carteirinha', 'Ficha cadastral', 'Foto exemplo', texto, quantidade]) assert.ok(html.includes(valor), valor);
    assert.match(html, /aria-label="Pessoa selecionada"/);
  }
});
