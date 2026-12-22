import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React, { type ReactNode, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AlertaValidadeCarteirinha } from '../src/modules/pessoas/AlertaValidadeCarteirinha';

function botoes(node: ReactNode): ReactElement<any>[] {
  const encontrados: ReactElement<any>[] = [];
  React.Children.forEach(node, (item) => {
    if (!React.isValidElement<any>(item)) return;
    if (item.type === 'button') encontrados.push(item);
    encontrados.push(...botoes(item.props.children));
  });
  return encontrados;
}

test('Sim e Não enviam escolhas opostas; cancelar e fechar não iniciam emissão', () => {
  const escolhas: boolean[] = [];
  let cancelamentos = 0;
  const alerta = AlertaValidadeCarteirinha({ emitindo: false, erro: '', cancelarRef: null,
    onCancelar: () => { cancelamentos++; }, onEscolher: (valor) => escolhas.push(valor) });
  const html = renderToStaticMarkup(alerta);
  assert.match(html, /Deseja atualizar a validade da carteirinha\?/);
  const buttons = botoes(alerta);
  const button = (texto: string) => buttons.find((item) => item.props.children === texto)!;
  button('Sim').props.onClick();
  button('Não').props.onClick();
  assert.deepEqual(escolhas, [true, false]);
  button('Cancelar').props.onClick();
  buttons.find((item) => item.props['aria-label'] === 'Fechar e cancelar emissão')!.props.onClick();
  assert.equal(cancelamentos, 2);
  assert.deepEqual(escolhas, [true, false]);
});

test('enquanto emite, desabilita escolhas e cancelamento e informa progresso', () => {
  const alerta = AlertaValidadeCarteirinha({ emitindo: true, erro: '', cancelarRef: null, onCancelar: () => {}, onEscolher: () => {} });
  assert.ok(botoes(alerta).every((item) => item.props.disabled));
  assert.match(renderToStaticMarkup(alerta), /Gerando PDF e registrando emissão/);
});
