import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { fichaCadastralRoutes } from '../src/modules/pessoas/ficha-cadastral.routes';
import type { DadosFichaCadastral } from '../src/modules/pessoas/pdf-ficha-cadastral';

function ambiente(opcoes: { permissao?: 'completa' | 'mascarada' | 'ausente' | 'nula'; bloqueada?: boolean; falhaLog?: boolean; falhaPdf?: boolean } = {}) {
  const eventos: string[] = [];
  const comandos: string[] = [];
  let auditoria: Record<string, unknown> | undefined;
  let pdfDados: DadosFichaCadastral | undefined;
  class Transaction { async begin() { eventos.push('begin'); } async commit() { eventos.push('commit'); } async rollback() { eventos.push('rollback'); } }
  class Request {
    private valores: Record<string, unknown> = {};
    input(nome: string, _tipo: unknown, valor: unknown) { this.valores[nome] = valor; return this; }
    async query(sql: string) {
      comandos.push(sql);
      if (sql.includes('FROM dbo.USUARIO_PERMISSAO')) return { recordset: opcoes.permissao === 'ausente' ? [] : [{ dadosCompletos: opcoes.permissao === 'completa' ? 1 : 0 }] };
      if (sql.includes('FROM dbo.PESSOAS p')) return { recordset: opcoes.bloqueada ? [] : [{ cpf: '00000000000', nome: 'Joana Exemplo', nomeSocial: null, pai: 'João Exemplo', mae: 'Maria Exemplo', endereco: 'Rua Exemplo', complemento: 'Sala 2', foto: Buffer.from('imagem fictícia') }] };
      if (sql.includes('FROM dbo.FILIADO f')) return { recordset: [{ matricula: '1', empresa: 'Ente A', predio: 'Prédio A', associado: -1 }, { matricula: '2', empresa: 'Ente B', predio: null, associado: 0 }] };
      if (sql.includes('FROM dbo.DEPENDENTES d')) return { recordset: [{ nome: 'Filho Exemplo', sexo: 'M', nascimento: '01/01/2010', parentesco: 'Filho' }] };
      if (sql.includes('FROM dbo.SINDICATO')) return { recordset: [{ entidade: 'Sindicato Exemplo', logo: null }] };
      if (sql.includes('INSERT INTO dbo.SYS_LOGS')) { auditoria = this.valores; eventos.push('log'); if (opcoes.falhaLog) throw new Error('falha fictícia'); return { recordset: [] }; }
      throw new Error('Consulta inesperada');
    }
  }
  const banco = { Transaction, Request, ISOLATION_LEVEL: { SERIALIZABLE: 4 }, VarChar: () => 'varchar' };
  const gerar = async (dados: DadosFichaCadastral) => { pdfDados = dados; eventos.push('pdf'); if (opcoes.falhaPdf) throw new Error('falha fictícia'); return new Uint8Array([37, 80, 68, 70]); };
  return { eventos, comandos, getDados: () => pdfDados, getAuditoria: () => auditoria, dependencias: { banco, gerar, conectar: async () => ({}) } };
}

async function executar(opcoes: Parameters<typeof ambiente>[0], autenticado = true) {
  const fake = ambiente(opcoes); const app = Fastify();
  await app.register(jwt, { secret: 'segredo-de-teste-sem-dados-reais' });
  await fichaCadastralRoutes(app, { dependencias: fake.dependencias as any }); await app.ready();
  const token = app.jwt.sign({ login: 'teste' });
  const response = await app.inject({ method: 'POST', url: '/ficha-cadastral', headers: autenticado ? { authorization: `Bearer ${token}` } : {}, payload: { cpf: '00000000000' } });
  await app.close(); return { ...fake, response };
}

test('sem autenticação ou pessoa disponível não gera nem audita', async () => {
  const anonimo = await executar({}, false); assert.equal(anonimo.response.statusCode, 401); assert.deepEqual(anonimo.eventos, []);
  const bloqueado = await executar({ bloqueada: true }); assert.equal(bloqueado.response.statusCode, 404); assert.deepEqual(bloqueado.eventos, ['begin', 'rollback']);
  assert.match(bloqueado.comandos.find(c => c.includes('FROM dbo.PESSOAS p'))!, /ANONIMIZAR[\s\S]*BLOQ_DADOS/);
});

test('somente permissão explícita permite dados completos, e log é gravado antes do retorno', async () => {
  const completo = await executar({ permissao: 'completa' });
  assert.equal(completo.response.statusCode, 200); assert.equal(completo.response.headers['x-ficha-mascarada'], 'nao');
  assert.deepEqual(completo.eventos, ['begin', 'pdf', 'log', 'commit']);
  const dados = completo.getDados()!;
  assert.equal(completo.getAuditoria()?.cpf, '00000000000'); assert.equal(completo.getAuditoria()?.login, 'teste');
  assert.equal(dados.mascarada, false);
  assert.ok(dados.foto); assert.equal(dados.vinculos.length, 2);
  assert.equal(dados.secoes[0].campos.find(c => c.titulo === 'Mãe')?.valor, 'Maria Exemplo');
  assert.equal(dados.secoes[0].campos.find(c => c.titulo === 'Complemento')?.valor, 'Sala 2');
  assert.equal(dados.vinculos[0].find(c => c.titulo === 'Prédio')?.valor, 'Prédio A');
  assert.equal(dados.vinculos[1].find(c => c.titulo === 'Prédio')?.valor, 'Não informado');
  assert.match(completo.comandos.find(c => c.includes('INSERT INTO dbo.SYS_LOGS'))!, /@login[\s\S]*GETDATE\(\)[\s\S]*@cpf/);
  assert.ok(completo.comandos.every(c => !/UPDATE\s+dbo\.PESSOAS|PESSOAS_CHAVE_FICHA|QRCODE/i.test(c)));
});

test('usuários mascarados ou sem configuração não recebem foto ou dados dos dependentes', async () => {
  for (const permissao of ['mascarada', 'ausente', 'nula'] as const) {
    const result = await executar({ permissao });
    assert.equal(result.response.statusCode, 200); assert.equal(result.response.headers['x-ficha-mascarada'], 'sim');
    const dados = result.getDados()!;
    assert.equal(dados.mascarada, true);
    assert.equal(dados.foto, null); assert.equal(dados.vinculos.length, 2);
    assert.ok(dados.dependentes[0].every(c => c.valor === 'Dados protegidos'));
    assert.ok(!JSON.stringify(dados).includes('Filho Exemplo'));
    assert.equal(dados.secoes[0].campos.find(c => c.titulo === 'CPF')?.valor, '000.XXX.XXX-00');
    assert.equal(dados.vinculos[0].find(c => c.titulo === 'Matrícula')?.valor, 'Dados protegidos');
  }
});

test('falha na geração ou no log cancela o retorno da ficha', async () => {
  const pdf = await executar({ falhaPdf: true }); assert.equal(pdf.response.statusCode, 500); assert.deepEqual(pdf.eventos, ['begin', 'pdf', 'rollback']);
  const log = await executar({ falhaLog: true }); assert.equal(log.response.statusCode, 500); assert.deepEqual(log.eventos, ['begin', 'pdf', 'log', 'rollback']);
});
