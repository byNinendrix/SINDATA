import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { layoutInicial, type ConfiguracaoModelo } from '../src/modules/configuracoes/layoutCarteirinha';
import { layoutsParaImpressao } from '../src/modules/pessoas/layoutImpressao';

test('preserva configuração salva de cada lado para os três modelos', () => {
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    const frente = layoutInicial(modelo, 'frente');
    const verso = layoutInicial(modelo, 'verso');
    frente.nome = { ...frente.nome, x: 7, visivel: false, alinhamento: 'direita' };
    verso.cidade = { ...verso.cidade, x: 13, largura: 40, alinhamento: 'esquerda' };
    const config: ConfiguracaoModelo = { frente: { layout: frente, revisao: 4 }, verso: { layout: verso, revisao: 2 } };
    for (const ilustrativa of [false, true]) {
      const saida = layoutsParaImpressao(modelo, config, ilustrativa);
      assert.deepEqual(saida.frente, frente);
      assert.deepEqual(saida.verso, verso);
    }
  }
});

test('cada modelo ilustrativo usa seus padrões quando não há configuração salva', () => {
  const config: ConfiguracaoModelo = { frente: { layout: null, revisao: 0 }, verso: { layout: null, revisao: 0 } };
  for (const modelo of ['professor', 'funcionario', 'direcao'] as const) {
    assert.deepEqual(layoutsParaImpressao(modelo, config, true), { frente: layoutInicial(modelo, 'frente'), verso: layoutInicial(modelo, 'verso') });
    assert.deepEqual(layoutsParaImpressao(modelo, config), { frente: undefined, verso: undefined });
  }
});
