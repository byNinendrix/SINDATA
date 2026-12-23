import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { abasPessoasRoutes, consultasAbas, viewProcessosCompativel } from '../src/modules/pessoas/abas-pessoas.routes';

const view = 'CREATE VIEW [dbo].[vw_pessoas_documentos_processos] AS SELECT guid, id_pessoa, anexo_arquivo, anexo_descricao, anexo_data, anexo_usuario, caminho_arquivo FROM i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO';
async function executar(aba: string, opcoes: { cpf?: string; autenticado?: boolean; pessoa?: boolean; ids?: number; idsProcessos?: number; situacaoCpf?: string; falha?: boolean; falhaFonte?: boolean; linhas?: number; pagina?: number; tipo?: string; view?: string } = {}) {
  const comandos: Array<{ sql: string; params: Record<string, unknown> }> = [];
  const pool = { request() {
    const params: Record<string, unknown> = {};
    return { input(chave: string, _tipo: unknown, valor: unknown) { params[chave] = valor; return this; },
      async query(sql: string) {
        comandos.push({ sql, params });
        if (opcoes.falha) throw new Error('Erro simulado');
        if (opcoes.falhaFonte && sql.includes('OBJECT_DEFINITION')) throw new Error('Fonte indisponível');
        if (sql.includes('quantidadeId')) return { recordset: opcoes.pessoa === false ? [] : [{ idPessoa: '123', quantidadeId: opcoes.ids ?? 1 }] };
        if (sql.includes('OBJECT_DEFINITION')) return { recordset: [{ definicao: opcoes.view ?? view, tipoPessoa: opcoes.tipo ?? 'bigint', tipoCadastro: 'bigint', tipoAnexo: 'bigint' }] };
        if (sql.includes('quantidadeSgs')) {
          const linhas = Array.from({ length: opcoes.linhas ?? 0 }, (_, i) => ({ registro: `segredo-${i}`, arquivo: `arquivo-${i}`, descricao: null, data: null, usuario: null }));
          return { recordset: (linhas.length ? linhas : [{ registro: null, arquivo: null, descricao: null, data: null, usuario: null }]).map(linha => ({ quantidadeSgs: opcoes.ids ?? 1, quantidadeProcessos: opcoes.idsProcessos ?? 1, situacaoCpf: opcoes.situacaoCpf ?? 'igual', ...linha })) };
        }
        return { recordset: Array.from({ length: opcoes.linhas ?? 0 }, (_, indice) => ({ indice })) };
      }
    };
  } };
  const app = Fastify();
  await app.register(jwt, { secret: 'segredo-de-teste-sem-dados-reais' });
  await abasPessoasRoutes(app, { conectar: (async () => pool) as any });
  await app.ready();
  const token = app.jwt.sign({ login: 'teste' });
  const response = await app.inject({ method: 'POST', url: `/abas/${aba}`,
    headers: opcoes.autenticado === false ? {} : { authorization: `Bearer ${token}` },
    payload: { cpf: opcoes.cpf ?? '00000000000', pagina: opcoes.pagina ?? 1 } });
  await app.close();
  return { response, comandos };
}

test('requer autenticação, CPF válido e pessoa disponível', async () => {
  assert.equal((await executar('eventos', { autenticado: false })).response.statusCode, 401);
  assert.equal((await executar('eventos', { cpf: '123' })).response.statusCode, 400);
  const ausente = await executar('eventos', { pessoa: false });
  assert.equal(ausente.response.statusCode, 404);
  assert.equal(ausente.comandos.length, 1);
  assert.match(ausente.comandos[0].sql, /ANONIMIZAR/);
  assert.match(ausente.comandos[0].sql, /BLOQ_DADOS/);
});

test('cada fonte aplica CPF parametrizado, bloqueio e paginação', async () => {
  for (const aba of Object.keys(consultasAbas)) {
    const { response, comandos } = await executar(aba, { linhas: 51, pagina: 2 });
    assert.equal(response.statusCode, 200, aba);
    assert.equal(response.json().data.items.length, 50);
    assert.equal(response.json().data.hasMore, true);
    assert.equal(comandos[1].params.cpf, '00000000000');
    assert.equal(comandos[1].params.offset, 50);
    assert.match(comandos[1].sql, /p\.CPF = @cpf/);
    assert.match(comandos[1].sql, /ANONIMIZAR/);
    assert.match(comandos[1].sql, /BLOQ_DADOS/);
    assert.doesNotMatch(comandos[1].sql, /\b(INSERT|UPDATE|DELETE|EXEC)\b/i);
  }
});

test('identificadores ambíguos não consultam as fontes por ID', async () => {
  for (const aba of ['eventos', 'anexos']) {
    const result = await executar(aba, { ids: 2 });
    assert.equal(result.response.statusCode, 503);
    assert.equal(result.comandos.length, 1);
  }
});

test('processos usam ID da pessoa, preservam paginação e sinalizam CPF divergente sem revelar identificadores', async () => {
  const processos = await executar('processos', { situacaoCpf: 'divergente', linhas: 51, pagina: 2 });
  assert.equal(processos.response.statusCode, 200);
  assert.equal(processos.response.json().data.situacaoCpf, 'divergente');
  assert.equal(processos.response.json().data.items.length, 50);
  assert.equal(processos.response.json().data.hasMore, true);
  assert.doesNotMatch(processos.response.body, /segredo-|registro|guid/i);
  assert.match(processos.comandos[2].sql, /x\.id_pessoa=p\.ID_PESSOA/);
  assert.match(processos.comandos[2].sql, /p\.CPF = @cpf/);
  assert.equal(processos.comandos[2].params.offset, 50);
  const vazio = await executar('processos', { idsProcessos: 0, situacaoCpf: 'sem_cadastro' });
  assert.deepEqual(vazio.response.json().data.items, []);
  assert.equal(vazio.response.json().data.situacaoCpf, 'sem_cadastro');
});

test('processos preservam os estados CPF não informado e formato não comparável', async () => {
  for (const situacaoCpf of ['nao_informado', 'formato_nao_comparavel']) {
    const resultado = await executar('processos', { situacaoCpf });
    assert.equal(resultado.response.statusCode, 200);
    assert.equal(resultado.response.json().data.situacaoCpf, situacaoCpf);
  }
  const falha = await executar('processos', { falhaFonte: true });
  assert.equal(falha.response.statusCode, 503);
  assert.match(falha.response.json().message, /Não foi possível consultar os documentos de processos/);
});

test('processos bloqueiam ID ambíguo, fonte alterada e tipos não confirmados', async () => {
  for (const opcoes of [{ ids: 2 }, { idsProcessos: 2 }, { view: view + ' WHERE 1=1' }, { tipo: 'int' }, { falhaFonte: true }]) {
    const resultado = await executar('processos', opcoes);
    assert.equal(resultado.response.statusCode, 503);
    assert.equal(resultado.response.json().data, undefined);
  }
  assert.equal(viewProcessosCompativel(view + ';'), true);
  assert.equal(viewProcessosCompativel(view + ' WHERE 1=1'), false);
  assert.equal(viewProcessosCompativel(null), false);
});

test('fonte com erro informa indisponibilidade sem retornar detalhes', async () => {
  const falha = await executar('eventos', { falha: true });
  assert.equal(falha.response.statusCode, 503);
  assert.doesNotMatch(falha.response.body, /Erro simulado/);
  assert.equal((await executar('inexistente')).response.statusCode, 404);
});
