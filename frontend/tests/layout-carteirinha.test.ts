import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { campoEhTexto, campos, estiloAlinhamento, layoutInicial, limitarRetangulo, moverRetangulo } from '../src/modules/configuracoes/layoutCarteirinha';

test('cada lado oferece os oito componentes com posições independentes', () => {
  const frente = layoutInicial('professor', 'frente');
  const verso = layoutInicial('professor', 'verso');
  assert.equal(campos.length, 8);
  assert.equal(Object.keys(frente).length, 8);
  assert.equal(Object.keys(verso).length, 8);
  assert.equal(frente.foto.visivel, true);
  assert.equal(verso.foto.visivel, false);
  assert.equal(verso.qr.visivel, true);
  frente.nome.x = 50;
  assert.notEqual(verso.nome.x, frente.nome.x);
  assert.notEqual(layoutInicial('professor', 'frente').nome.x, frente.nome.x);
});

test('alinhamento de texto preserva o centro para configurações antigas', () => {
  assert.deepEqual(estiloAlinhamento(undefined), { textAlign: 'center', justifyContent: 'center' });
  assert.deepEqual(estiloAlinhamento('esquerda'), { textAlign: 'left', justifyContent: 'flex-start' });
  assert.deepEqual(estiloAlinhamento('direita'), { textAlign: 'right', justifyContent: 'flex-end' });
  assert.equal(campoEhTexto('foto'), false);
  assert.equal(campoEhTexto('qr'), false);
  assert.equal(campoEhTexto('sangue'), true);
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    for (const lado of ['frente', 'verso'] as const) {
      const ret = layoutInicial(modelo, lado).nome;
      assert.equal(ret.alinhamento, 'centro');
      assert.equal(limitarRetangulo({ ...ret, x: 99, alinhamento: 'direita' }).alinhamento, 'direita');
    }
  }
});

test('o arraste preserva proporções em quadros de tamanhos diferentes', () => {
  const retangulo = { x: 10, y: 20, largura: 30, altura: 20, visivel: true };
  assert.deepEqual(moverRetangulo(retangulo, 20, 10, 200, 100), moverRetangulo(retangulo, 40, 20, 400, 200));
  assert.equal(moverRetangulo(retangulo, 400, 400, 200, 100).x, 70);
  assert.deepEqual(moverRetangulo(retangulo, 10, 10, 0, 100), retangulo);
});

test('mantém dimensões e posição dentro dos limites da carteirinha', () => {
  assert.deepEqual(limitarRetangulo({ x: 95, y: -5, largura: 20, altura: 120, visivel: true }),
    { x: 80, y: 0, largura: 20, altura: 100, visivel: true });
  assert.deepEqual(limitarRetangulo({ x: NaN, y: 5.56, largura: 0, altura: 2.34, visivel: false }),
    { x: 0, y: 5.6, largura: 1, altura: 2.3, visivel: false });
});
