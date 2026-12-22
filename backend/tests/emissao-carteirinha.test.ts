import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { emissaoCarteirinhaRoutes } from '../src/modules/pessoas/emissao-carteirinha';

function setup(options: { semPermissao?: boolean; semVinculo?: boolean; falhaPdf?: boolean; falhaLog?: boolean; modelo?: number; semLayout?: boolean; chave?: string } = {}) {
  const eventos: string[] = [];
  const valores: Record<string, unknown> = {};
  const r = { x: 0, y: 0, largura: 10, altura: 10, visivel: true };
  const layout = JSON.stringify({ foto: r, nome: r, sangue: r, cpf: r, cidade: r, qr: r, emissao: r, validade: r });
  class Transaction {
    async begin() { eventos.push('begin'); }
    async commit() { eventos.push('commit'); }
    async rollback() { eventos.push('rollback'); }
  }
  class Request {
    input(name: string, _type: unknown, value: unknown) { valores[name] = value; return this; }
    async query(sql: string) {
      if (sql.includes('FROM dbo.USUARIO_PERMISSAO')) return { recordset: [{ permitido: options.semPermissao ? 0 : 1 }] };
      if (sql.includes('FROM dbo.FILIADO')) return { recordset: [{ ativo: options.semVinculo ? 0 : 1 }] };
      if (sql.includes('FROM dbo.PESSOAS WITH')) return { recordset: [{ nome: 'Pessoa exemplo', nomeSocial: null, modelo: options.modelo ?? 0, sangue: null, cidade: null, foto: null, emissao: '2026-01-01', validadeAnterior: '2027-03-01', validadeNova: '2028-01-01' }] };
      if (sql.includes('FROM dbo.SINDICATO')) return { recordset: [{ frente: Buffer.from('frente'), verso: Buffer.from('verso'), url: 'https://exemplo.invalid/sintese/' }] };
      if (sql.includes('FROM dbo.SINDATA_CARTEIRINHA_LAYOUT')) return { recordset: options.semLayout ? [] : [{ lado: 'frente', json: layout }, { lado: 'verso', json: layout }] };
      if (sql.includes('FROM dbo.PESSOAS_CHAVE_FICHA')) {
        assert.match(sql, /ORDER BY DATA DESC, REGISTRO DESC/);
        return { recordset: options.chave ? [{ chave: options.chave }] : [] };
      }
      if (sql.includes('UPDATE dbo.PESSOAS')) { eventos.push('update'); return { recordset: [] }; }
      if (sql.includes('INSERT INTO dbo.SYS_LOGS')) { eventos.push('log'); if (options.falhaLog) throw Error('falha simulada'); return { recordset: [] }; }
      throw Error('Consulta inesperada');
    }
  }
  const banco = { Transaction, Request, ISOLATION_LEVEL: { SERIALIZABLE: 4 }, VarChar: () => 'varchar', Bit: 'bit' };
  const gerar = async (dados: { validade: string; qrConteudo: string; qrIlustrativo: boolean }) => {
    valores.qrConteudo = dados.qrConteudo; valores.qrIlustrativo = dados.qrIlustrativo;
    eventos.push(`pdf:${dados.validade}`); if (options.falhaPdf) throw Error('falha simulada'); return new Uint8Array([37, 80, 68, 70]);
  };
  return { eventos, valores, dependencias: { banco, gerar, conectar: async () => ({}) } };
}

async function executar(opcoes: Parameters<typeof setup>[0], atualizarValidade = false, autenticado = true) {
  const fake = setup(opcoes);
  const app = Fastify();
  await app.register(jwt, { secret: 'segredo-de-teste-sem-dados-reais' });
  await emissaoCarteirinhaRoutes(app, { dependencias: fake.dependencias as any });
  await app.ready();
  const token = app.jwt.sign({ login: 'teste' });
  const response = await app.inject({ method: 'POST', url: '/carteirinha/emitir', headers: autenticado ? { authorization: `Bearer ${token}` } : {}, payload: { cpf: '00000000000', atualizarValidade } });
  await app.close();
  return { ...fake, response };
}

test('sem autenticação, permissão ou vínculo ativo não registra emissão', async () => {
  const anônimo = await executar({}, false, false);
  assert.equal(anônimo.response.statusCode, 401);
  assert.deepEqual(anônimo.eventos, []);
  const semPermissao = await executar({ semPermissao: true });
  assert.equal(semPermissao.response.statusCode, 403);
  assert.deepEqual(semPermissao.eventos, ['begin', 'rollback']);
  const semVinculo = await executar({ semVinculo: true });
  assert.equal(semVinculo.response.statusCode, 409);
  assert.match(semVinculo.response.body, /não possui filiação ativa/);
  assert.deepEqual(semVinculo.eventos, ['begin', 'rollback']);
});

test('gera PDF antes de registrar e aplica a escolha de validade', async () => {
  for (const atualizar of [false, true]) {
    const result = await executar({}, atualizar);
    assert.equal(result.response.statusCode, 200);
    assert.match(result.response.headers['content-type']!, /application\/pdf/);
    assert.deepEqual(result.eventos, [`begin`, `pdf:${atualizar ? '01/01/2028' : '01/03/2027'}`, 'update', 'log', 'commit']);
    assert.equal(result.valores.atualizar, atualizar);
  }
});

test('falha de PDF ou gravação reverte a transação', async () => {
  const pdf = await executar({ falhaPdf: true });
  assert.equal(pdf.response.statusCode, 500);
  assert.deepEqual(pdf.eventos, ['begin', 'pdf:01/03/2027', 'rollback']);
  const log = await executar({ falhaLog: true });
  assert.equal(log.response.statusCode, 500);
  assert.deepEqual(log.eventos, ['begin', 'pdf:01/03/2027', 'update', 'log', 'rollback']);
});

test('modelo determina layouts e impede emissão quando estão ausentes ou são desconhecidos', async () => {
  const direcao = await executar({ modelo: 1 });
  assert.equal(direcao.response.statusCode, 200);
  assert.equal(direcao.valores.modelo, 'direcao');
  const semLayout = await executar({ semLayout: true });
  assert.equal(semLayout.response.statusCode, 409);
  assert.match(semLayout.response.body, /layouts da frente e do verso/);
  assert.deepEqual(semLayout.eventos, ['begin', 'rollback']);
  const desconhecido = await executar({ modelo: 9 });
  assert.equal(desconhecido.response.statusCode, 409);
  assert.deepEqual(desconhecido.eventos, ['begin', 'rollback']);
});

test('emissão informa se o QR é ilustrativo e preserva chave existente', async () => {
  const semChave = await executar({});
  assert.equal(semChave.response.headers['x-qrcode-ilustrativo'], 'sim');
  assert.equal(semChave.valores.qrIlustrativo, true);
  const comChave = await executar({ chave: 'chave-exemplo' });
  assert.equal(comChave.response.headers['x-qrcode-ilustrativo'], 'nao');
  assert.equal(comChave.valores.qrIlustrativo, false);
  assert.match(String(comChave.valores.qrConteudo), /exemplo\.invalid/);
  assert.deepEqual(comChave.eventos, ['begin', 'pdf:01/03/2027', 'update', 'log', 'commit']);
});
