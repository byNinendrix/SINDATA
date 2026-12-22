import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfiguradorCarteirinha, ControleAlinhamento } from '../src/modules/configuracoes/ConfiguradorCarteirinha';
import { AbasModelosCarteirinha, proximaAba } from '../src/modules/configuracoes/AbasModelosCarteirinha';

test('configurador apresenta fundo, modelos, lados e controles acessíveis', () => {
  const html = renderToStaticMarkup(<ConfiguradorCarteirinha modelo="professor" fundos={{ professor: { frente: 'blob:fundo-frente', verso: 'blob:fundo-verso' } }} onSalvar={async () => {}} />);
  for (const texto of ['blob:fundo-frente', 'blob:fundo-verso', 'Frente', 'Verso', 'Tipo sanguíneo', 'QR Code', 'Data de emissão', 'Validade', 'Posição horizontal', 'Posição vertical', 'Largura', 'Altura']) assert.ok(html.includes(texto), texto);
  assert.match(html, /aria-label="Prévia da frente"/);
  assert.match(html, /aria-label="Prévia do verso"/);
  assert.equal((html.match(/<img\b/g) ?? []).length, 2);
  assert.match(html, /Use as setas para mover/);
  assert.match(html, /type="checkbox"/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /dados na carteirinha são exemplos/);
  assert.match(html, /Salvar configuração/);
  const salvar = html.match(/<button[^>]*>[^<]*(?:<svg[\s\S]*?<\/svg>)?Salvar configuração<\/button>/)?.[0] ?? '';
  assert.ok(salvar);
  assert.doesNotMatch(salvar, /\sdisabled(?:=|\s|>)/);
  const selecionado = html.match(/<button[^>]*aria-label="Foto, frente[^>]*aria-pressed="true"[^>]*>/)?.[0] ?? '';
  assert.match(selecionado, /border:3px solid #1d4ed8/);
  assert.match(selecionado, /background-color:#eff6ff/);
  const naoSelecionado = html.match(/<button[^>]*aria-label="Nome, frente[^>]*>/)?.[0] ?? '';
  assert.match(naoSelecionado, /border:2px dashed #0f172a/);
  assert.match(naoSelecionado, /background-color:#ffffff/);
  assert.match(naoSelecionado, /text-align:center;justify-content:center/);
});

test('alinhamento é oferecido apenas para texto com centro como padrão', () => {
  const texto = renderToStaticMarkup(<ControleAlinhamento id="teste" campo="nome" valor={undefined} onChange={() => {}} />);
  assert.match(texto, /Alinhamento horizontal/);
  assert.match(texto, /value="centro" selected/);
  assert.match(texto, /Esquerda/);
  assert.match(texto, /Direita/);
  assert.equal(renderToStaticMarkup(<ControleAlinhamento id="foto" campo="foto" valor={undefined} onChange={() => {}} />), '');
  assert.equal(renderToStaticMarkup(<ControleAlinhamento id="qr" campo="qr" valor={undefined} onChange={() => {}} />), '');
});

test('abas indicam a seleção e aceitam navegação por teclado', () => {
  const html = renderToStaticMarkup(<AbasModelosCarteirinha ativa="funcionario" onChange={() => {}} />);
  for (const titulo of ['Professor(a)', 'Funcionário(a)', 'Direção/Coordenação']) assert.ok(html.includes(titulo));
  assert.equal((html.match(/role="tab"/g) ?? []).length, 3);
  assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1);
  assert.match(html, /aria-controls="painel-carteirinha-funcionario"/);
  const selecionada = html.match(/<button[^>]*aria-selected="true"[^>]*>/)?.[0] ?? '';
  assert.match(selecionada, /bg-slate-900/);
  assert.match(selecionada, /text-white/);
  assert.equal(proximaAba(0, 'ArrowLeft'), 2);
  assert.equal(proximaAba(2, 'ArrowRight'), 0);
  assert.equal(proximaAba(1, 'Home'), 0);
  assert.equal(proximaAba(1, 'End'), 2);
  assert.equal(proximaAba(1, 'Tab'), null);
});

test('componentes visíveis dos dois lados têm contornos nos três modelos', () => {
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    const html = renderToStaticMarkup(<ConfiguradorCarteirinha modelo={modelo} fundos={{}} />);
    const componentes = [...html.matchAll(/<button[^>]*aria-label="[^"]*Use as setas para mover\.[^>]*>/g)].map((m) => m[0]);
    assert.equal(componentes.length, 8, modelo);
    assert.equal(componentes.filter((item) => item.includes('border:3px solid #1d4ed8')).length, 1, modelo);
    assert.equal(componentes.filter((item) => item.includes('border:2px dashed #0f172a')).length, 7, modelo);
    assert.equal(componentes.filter((item) => item.includes(', frente.')).length, 4, modelo);
    assert.equal(componentes.filter((item) => item.includes(', verso.')).length, 4, modelo);
    assert.match(html, /aria-label="Data de emissão, verso\.[^>]*>01\/01\/2026<\/button>/);
    assert.match(html, /aria-label="Validade, verso\.[^>]*>01\/01\/2028<\/button>/);
  }
});
