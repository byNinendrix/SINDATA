import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ModeloCarteirinha } from '../src/modules/pessoas/ModeloCarteirinha';
import type { Pessoa } from '../src/modules/pessoas/DadosPessoa';
import { layoutInicial } from '../src/modules/configuracoes/layoutCarteirinha';
import { layoutsParaImpressao } from '../src/modules/pessoas/layoutImpressao';

test('prévia usa dados do modelo e identifica os dois lados como sem validade', () => {
  const base = { cpf: '12345678901', nome: 'Nome cadastrado', nomeSocial: 'Nome social', cidade: 'Cidade', cidadeCarteirinha: null,
    dataEmissaoCarteira: null, dataValidadeCarteira: null, sangue: null, modeloCarteira: 0 } as Pessoa;
  const imagens = { frente: 'blob:frente', verso: 'blob:verso', foto: null };
  const professor = renderToStaticMarkup(<ModeloCarteirinha pessoa={base} imagens={imagens} />);
  assert.match(professor, /Nome social/);
  assert.match(professor, /123\.456\.789-01/);
  assert.match(professor, /Cidade/);
  assert.equal((professor.match(/PRÉVIA — SEM VALIDADE/g) ?? []).length, 2);
  assert.match(professor, /<span>Não informada<\/span><span>Não informada<\/span>/);
  const direcao = renderToStaticMarkup(<ModeloCarteirinha pessoa={{ ...base, modeloCarteira: 1 }} imagens={imagens} />);
  assert.match(direcao, /Nome cadastrado/);
  assert.match(direcao, /carteirinha-foto-direcao/);
});

test('prévia respeita posição e visibilidade de layout informado sem gerar QR de autenticação', () => {
  const pessoa = { cpf: '12345678901', nome: 'Nome cadastrado', nomeSocial: null, cidade: 'Cidade', cidadeCarteirinha: null,
    dataEmissaoCarteira: null, dataValidadeCarteira: null, sangue: 'O+', modeloCarteira: 0 } as Pessoa;
  const frente = layoutInicial('professor', 'frente');
  const verso = layoutInicial('professor', 'verso');
  frente.nome = { ...frente.nome, x: 21, visivel: false };
  frente.cpf = { ...frente.cpf, x: 33 };
  const html = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={{ frente: 'blob:f', verso: 'blob:v', foto: null }} layouts={{ frente, verso }} />);
  assert.doesNotMatch(html, /Nome cadastrado/);
  assert.match(html, /left:33%/);
  assert.match(html, /QR Code não disponível na prévia/);
  assert.equal((html.match(/PRÉVIA — SEM VALIDADE/g) ?? []).length, 2);
  const apenasFrente = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={{ frente: 'blob:f', verso: 'blob:v', foto: null }} layouts={{ frente }} />);
  assert.match(apenasFrente, /carteirinha-datas/);
});

test('prévia aplica alinhamento salvo em ambos os lados e centraliza layouts anteriores', () => {
  const pessoa = { cpf: '12345678901', nome: 'Nome', nomeSocial: null, cidade: 'Cidade', cidadeCarteirinha: null,
    dataEmissaoCarteira: null, dataValidadeCarteira: null, sangue: 'O+', modeloCarteira: 0 } as Pessoa;
  const frente = layoutInicial('professor', 'frente');
  const verso = layoutInicial('professor', 'verso');
  frente.nome.alinhamento = 'esquerda';
  delete frente.cpf.alinhamento;
  verso.cidade.alinhamento = 'direita';
  const html = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={{ frente: 'blob:f', verso: 'blob:v', foto: null }} layouts={{ frente, verso }} />);
  assert.match(html, /aria-label="Nome"[^>]*text-align:left;justify-content:flex-start/);
  assert.match(html, /aria-label="CPF"[^>]*text-align:center;justify-content:center/);
  assert.match(html, /aria-label="Cidade"[^>]*text-align:right;justify-content:flex-end/);
});

test('mostra somente as datas com e sem layout salvo', () => {
  const pessoa = { cpf: '12345678901', nome: 'Nome', nomeSocial: null, cidade: 'Cidade', cidadeCarteirinha: null,
    dataEmissaoCarteira: '2026-01-02T00:00:00.000Z', dataValidadeCarteira: '2028-03-04T00:00:00.000Z', sangue: null, modeloCarteira: 0 } as Pessoa;
  const imagens = { frente: 'blob:f', verso: 'blob:v', foto: null };
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    const verso = layoutInicial(modelo, 'verso');
    const html = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={imagens} layouts={{ verso }} />);
    assert.match(html, /aria-label="Data de emissão"[^>]*>02\/01\/2026<\/div>/);
    assert.match(html, /aria-label="Validade"[^>]*>04\/03\/2028<\/div>/);
    assert.doesNotMatch(html, /Emissão registrada:|Validade registrada:/);
  }
  const anterior = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={imagens} />);
  assert.match(anterior, /<span>02\/01\/2026<\/span><span>04\/03\/2028<\/span>/);
  assert.doesNotMatch(anterior, /Emissão registrada:|Validade registrada:/);
});

test('renderização para três modelos respeita geometria, visibilidade e alinhamento em cada lado', () => {
  const pessoa = { cpf: '12345678901', nome: 'Nome', nomeSocial: null, cidade: 'Cidade', cidadeCarteirinha: null,
    dataEmissaoCarteira: null, dataValidadeCarteira: null, sangue: 'O+', modeloCarteira: 0 } as Pessoa;
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    const frente = layoutInicial(modelo, 'frente');
    const verso = layoutInicial(modelo, 'verso');
    frente.nome = { x: 14, y: 21, largura: 42, altura: 15, visivel: true, alinhamento: 'esquerda' };
    frente.sangue.visivel = false;
    verso.cidade = { x: 23, y: 32, largura: 34, altura: 12, visivel: true, alinhamento: 'direita' };
    verso.qr.visivel = false;
    const html = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={{ frente: 'blob:f', verso: 'blob:v', foto: null }} layouts={{ frente, verso }} />);
    assert.match(html, /aria-label="Nome"[^>]*left:14%;top:21%;width:42%;height:15%;[^>]*text-align:left;justify-content:flex-start/, modelo);
    assert.match(html, /aria-label="Cidade"[^>]*left:23%;top:32%;width:34%;height:12%;[^>]*text-align:right;justify-content:flex-end/, modelo);
    assert.doesNotMatch(html, /aria-label="Tipo sanguíneo"|aria-label="QR Code"/, modelo);
  }
});

test('prévia ilustrativa de cada modelo renderiza fundos, layouts salvos e identificação nos dois lados', () => {
  const pessoa = { cpf: '00000000000', nome: 'Nome de exemplo', nomeSocial: null, cidade: 'Cidade de exemplo', cidadeCarteirinha: 'Cidade de exemplo',
    dataEmissaoCarteira: '2026-01-01T00:00:00.000Z', dataValidadeCarteira: '2028-01-01T00:00:00.000Z', sangue: 'O+', modeloCarteira: null } as Pessoa;
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    const frente = layoutInicial(modelo, 'frente');
    const verso = layoutInicial(modelo, 'verso');
    frente.nome = { x: 14, y: 21, largura: 42, altura: 15, visivel: true, alinhamento: 'esquerda' };
    verso.cidade = { x: 23, y: 32, largura: 34, altura: 12, visivel: true, alinhamento: 'direita' };
    const layouts = layoutsParaImpressao(modelo, { frente: { layout: frente, revisao: 1 }, verso: { layout: verso, revisao: 1 } }, true);
    const html = renderToStaticMarkup(<ModeloCarteirinha pessoa={pessoa} imagens={{ frente: `blob:${modelo}-frente`, verso: `blob:${modelo}-verso`, foto: null }} layouts={layouts} />);
    assert.match(html, new RegExp(`blob:${modelo}-frente`));
    assert.match(html, new RegExp(`blob:${modelo}-verso`));
    assert.match(html, /Nome de exemplo/);
    assert.match(html, /aria-label="Nome"[^>]*left:14%;top:21%;width:42%;height:15%;[^>]*text-align:left/);
    assert.match(html, /aria-label="Cidade"[^>]*left:23%;top:32%;width:34%;height:12%;[^>]*text-align:right/);
    assert.equal((html.match(/PRÉVIA — SEM VALIDADE/g) ?? []).length, 2);
    assert.equal((html.match(/<\/div><p class="carteirinha-marca">PRÉVIA — SEM VALIDADE<\/p><\/div>/g) ?? []).length, 2, 'identificação fica fora de cada lado da carteirinha');
  }
});
