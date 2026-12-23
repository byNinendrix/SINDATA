import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AvisoCpfProcessos, mensagemSemDocumentosProcessos } from '../src/modules/pessoas/AvisoCpfProcessos';

test('divergência e CPF não verificado têm avisos próprios e acessíveis', () => {
  const divergente = renderToStaticMarkup(<AvisoCpfProcessos situacao="divergente" />);
  const desconhecido = renderToStaticMarkup(<AvisoCpfProcessos situacao="nao_informado" />);
  const formato = renderToStaticMarkup(<AvisoCpfProcessos situacao="formato_nao_comparavel" />);
  const semCadastroComDocumento = renderToStaticMarkup(<AvisoCpfProcessos situacao="sem_cadastro" temDocumentos />);
  assert.match(divergente, /role="status"/);
  assert.match(divergente, /diverge/);
  assert.match(desconhecido, /CPF não está informado/);
  assert.match(formato, /formato que não permite/);
  assert.match(semCadastroComDocumento, /Não foi encontrado cadastro/);
  assert.equal(renderToStaticMarkup(<AvisoCpfProcessos situacao="sem_cadastro" />), '');
  assert.equal(renderToStaticMarkup(<AvisoCpfProcessos situacao="igual" />), '');
});

test('lista vazia distingue falta de cadastro, ausência de documentos e página vazia', () => {
  assert.match(mensagemSemDocumentosProcessos('sem_cadastro', 1), /cadastro de processos nem documentos/);
  assert.match(mensagemSemDocumentosProcessos('igual', 1), /Nenhum documento de processo/);
  assert.match(mensagemSemDocumentosProcessos('sem_cadastro', 2), /nesta página/);
});
