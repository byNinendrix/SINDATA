import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Filiacoes, type Filiacao } from '../src/modules/pessoas/Filiacoes';

test('mostra cada vínculo e preserva valores, códigos desconhecidos e campos ausentes', () => {
  const rows = [
    { codigoEmpresa: 'E1', empresa: 'Ente Um', codigoPredio: 'P1', matricula: 'M1', associado: -1, autorizarInss: 0, houveTroca: 'X', contratoEncerrado: false, motivoNaoContribuicaoId: 7, motivoNaoContribuicao: null },
    { codigoEmpresa: 'E2', empresa: null, codigoPredio: 'P2', matricula: 'M2', associado: 0, contratoEncerrado: null }
  ] as Filiacao[];
  const html = renderToStaticMarkup(<Filiacoes items={rows} />);
  assert.equal((html.match(/<details\b/g) ?? []).length, 2);
  assert.doesNotMatch(html, /<details[^>]*\bopen(?:=|\s|>)/);
  assert.match(html, /Ente Um/);
  assert.match(html, /Matrícula M2/);
  assert.match(html, /Autorizar INSS \(valor registrado\)/);
  assert.match(html, /Houve troca \(código\)/);
  assert.match(html, />X</);
  assert.match(html, />7</);
  assert.match(html, />Não</);
});

test('informa quando não há vínculos', () => {
  assert.match(renderToStaticMarkup(<Filiacoes items={[]} />), /não possui vínculos/);
});
