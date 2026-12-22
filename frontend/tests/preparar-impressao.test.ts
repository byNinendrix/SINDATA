import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { prepararImpressao } from '../src/modules/pessoas/prepararImpressao';

test('aplica configuração recém-carregada antes de iniciar a impressão', async () => {
  const eventos: string[] = [];
  await prepararImpressao(async () => { eventos.push('carregou'); return { revisao: 2 }; },
    (configuracao) => { eventos.push(`aplicou ${configuracao.revisao}`); },
    () => { eventos.push('imprimiu'); });
  assert.deepEqual(eventos, ['carregou', 'aplicou 2', 'imprimiu']);
});

test('não inicia a impressão quando a configuração não pode ser consultada', async () => {
  let imprimiu = false;
  await assert.rejects(prepararImpressao(async () => { throw new Error('falha'); }, () => {}, () => { imprimiu = true; }));
  assert.equal(imprimiu, false);
});
