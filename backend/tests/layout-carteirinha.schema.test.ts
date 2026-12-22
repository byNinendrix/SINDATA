import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { layoutCarteirinhaSchema, salvarLayoutSchema } from '../src/modules/configuracoes/layout-carteirinha.schema';

const campos = ['foto', 'nome', 'sangue', 'cpf', 'cidade', 'qr', 'emissao', 'validade'];
function layout() {
  return Object.fromEntries(campos.map((campo) => [campo, { x: 10, y: 10, largura: 20, altura: 20, visivel: true }]));
}

test('aceita layout completo dentro da carteirinha e revisão inicial', () => {
  // Um layout antigo não possui a propriedade de alinhamento.
  assert.equal(salvarLayoutSchema.safeParse({ layout: layout(), revisao: 0 }).success, true);
});

test('preserva os alinhamentos válidos e rejeita valores desconhecidos', () => {
  const completo = layout();
  for (const alinhamento of ['esquerda', 'centro', 'direita']) {
    const parsed = layoutCarteirinhaSchema.safeParse({ ...completo, nome: { ...completo.nome, alinhamento } });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.nome.alinhamento, alinhamento);
  }
  assert.equal(layoutCarteirinhaSchema.safeParse({ ...completo, nome: { ...completo.nome, alinhamento: 'outro' } }).success, false);
});

test('rejeita campos ausentes, extra e componentes fora da carteirinha', () => {
  const completo = layout();
  const incompleto = { ...completo }; delete incompleto.qr;
  assert.equal(layoutCarteirinhaSchema.safeParse(incompleto).success, false);
  assert.equal(layoutCarteirinhaSchema.safeParse({ ...completo, extra: completo.foto }).success, false);
  assert.equal(layoutCarteirinhaSchema.safeParse({ ...completo, cpf: { ...completo.cpf, x: 90, largura: 20 } }).success, false);
  assert.equal(salvarLayoutSchema.safeParse({ layout: completo, revisao: -1 }).success, false);
});
