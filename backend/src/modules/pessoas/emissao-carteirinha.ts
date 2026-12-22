import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSqlPool, sql } from '../../database/sqlserver';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { errorResponse } from '../../shared/utils/response';
import { layoutCarteirinhaSchema } from '../configuracoes/layout-carteirinha.schema';
import { gerarPdfCarteirinha, type LayoutCarteirinha } from './pdf-carteirinha';

const entrada = z.object({ cpf: z.string().regex(/^\d{11}$/), atualizarValidade: z.boolean() }).strict();
class FalhaEmissao extends Error { constructor(message: string, readonly status: number) { super(message); } }

export function conteudoQr(cpf: string, chave: string | null, endereco: string | null): { conteudo: string; ilustrativo: boolean } {
  if (chave && endereco) {
    try {
      const base = new URL(endereco.endsWith('/') ? endereco : `${endereco}/`);
      if (base.protocol === 'https:' || base.protocol === 'http:') {
        const url = new URL('form.jsp', base);
        url.searchParams.set('sys', 'SIF');
        url.searchParams.set('action', 'openform');
        url.searchParams.set('formID', '500000781');
        url.searchParams.set('mode', '-1');
        url.searchParams.set('goto', '-1');
        url.searchParams.set('filter', `PESSOAS_CHAVE_FICHA.CPF=${cpf};PESSOAS_CHAVE_FICHA.CHAVE=${chave}`);
        url.searchParams.set('scrolling', 'yes');
        return { conteudo: url.toString(), ilustrativo: false };
      }
    } catch { /* Sem URL válida: a alternativa não aponta para nenhum serviço. */ }
  }
  return { conteudo: 'SINDATA - QR ILUSTRATIVO - SEM VALIDACAO', ilustrativo: true };
}

function dataBr(texto: string | null): string {
  if (!texto) return 'Não informada';
  const [ano, mes, dia] = texto.split('-');
  return `${dia}/${mes}/${ano}`;
}

type Dependencias = { conectar: typeof getSqlPool; banco: typeof sql; gerar: typeof gerarPdfCarteirinha };

export async function emissaoCarteirinhaRoutes(app: FastifyInstance, options?: { dependencias?: Dependencias }) {
  const deps = options?.dependencias ?? { conectar: getSqlPool, banco: sql, gerar: gerarPdfCarteirinha };
  app.post('/carteirinha/emitir', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const parsed = entrada.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'Dados de emissão inválidos.', 400);
    const login = request.user.login;
    if (!login || login.length > 30) return errorResponse(reply, 'Usuário não disponível para registrar a emissão.', 403);
    const pool = await deps.conectar();
    const tx = new deps.banco.Transaction(pool);
    let iniciou = false;
    try {
      await tx.begin(deps.banco.ISOLATION_LEVEL.SERIALIZABLE);
      iniciou = true;
      const params = () => new deps.banco.Request(tx).input('cpf', deps.banco.VarChar(11), parsed.data.cpf).input('login', deps.banco.VarChar(120), login);
      const permissao = await params().query<{ permitido: number }>(`SELECT COUNT(*) AS permitido FROM dbo.USUARIO_PERMISSAO WITH (UPDLOCK, HOLDLOCK) WHERE usuario = @login AND emite_carteira = 1`);
      if (permissao.recordset[0]?.permitido !== 1) throw new FalhaEmissao('Usuário sem permissão para emitir carteirinha.', 403);
      const vinculo = await params().query<{ ativo: number }>(`SELECT COUNT(*) AS ativo FROM dbo.FILIADO WITH (UPDLOCK, HOLDLOCK) WHERE CPF = @cpf AND ASSOCIADO = -1`);
      if (!vinculo.recordset[0]?.ativo) throw new FalhaEmissao('Emissão indisponível: a pessoa não possui filiação ativa.', 409);
      const pessoa = await params().query<{
        nome: string | null; nomeSocial: string | null; modelo: number | null; sangue: string | null; cidade: string | null;
        foto: Buffer | null; emissao: string; validadeAnterior: string | null; validadeNova: string;
      }>(`SELECT NOME AS nome, NOME_SOCIAL AS nomeSocial, MODELO_CARTEIRA AS modelo, SANGUE_TP_RH AS sangue,
          COALESCE(CIDADE_CARTEIRINHA, CIDADE) AS cidade, CONVERT(varbinary(max), FOTO_IMG) AS foto,
          CONVERT(varchar(10), GETDATE(), 23) AS emissao, CONVERT(varchar(10), DATAVALCARTEIRA, 23) AS validadeAnterior,
          CONVERT(varchar(10), DATEADD(year, 2, CAST(GETDATE() AS date)), 23) AS validadeNova
        FROM dbo.PESSOAS WITH (UPDLOCK, HOLDLOCK)
        WHERE CPF = @cpf AND ISNULL(ANONIMIZAR, 0) = 0 AND ISNULL(BLOQ_DADOS, 0) = 0`);
      const p = pessoa.recordset[0];
      if (!p) throw new FalhaEmissao('Pessoa não encontrada ou indisponível para emissão.', 404);
      if (p.modelo !== 0 && p.modelo !== 1) throw new FalhaEmissao('Modelo de carteirinha não identificado.', 409);
      const modelo = p.modelo === 0 ? 'professor' : 'direcao';
      const sindicato = await new deps.banco.Request(tx).query<{ frente: Buffer | null; verso: Buffer | null; url: string | null }>(
        `SELECT TOP (2) CONVERT(varbinary(max), ${modelo === 'professor' ? 'IMG_CART_F_M' : 'IMG_CART_F_DIRECAO'}) AS frente,
          CONVERT(varbinary(max), ${modelo === 'professor' ? 'IMG_CART_V_M' : 'IMG_CART_V_DIRECAO'}) AS verso, URL AS url
         FROM dbo.SINDICATO WITH (UPDLOCK, HOLDLOCK)`);
      if (sindicato.recordset.length !== 1 || !sindicato.recordset[0].frente?.length || !sindicato.recordset[0].verso?.length)
        throw new FalhaEmissao('Fundos do modelo indisponíveis ou configuração de sindicato ambígua.', 409);
      const salvos = await new deps.banco.Request(tx).input('modelo', deps.banco.VarChar(20), modelo).query<{ lado: string; json: string }>(
        `SELECT LADO AS lado, LAYOUT_JSON AS json FROM dbo.SINDATA_CARTEIRINHA_LAYOUT WITH (UPDLOCK, HOLDLOCK) WHERE MODELO = @modelo`);
      const layouts: Partial<Record<'frente' | 'verso', LayoutCarteirinha>> = {};
      for (const row of salvos.recordset) {
        if (row.lado !== 'frente' && row.lado !== 'verso') continue;
        const resultado = layoutCarteirinhaSchema.safeParse(JSON.parse(row.json));
        if (!resultado.success) throw new FalhaEmissao('Layout salvo inválido.', 409);
        layouts[row.lado] = resultado.data;
      }
      if (!layouts.frente || !layouts.verso) throw new FalhaEmissao('Salve os layouts da frente e do verso antes de emitir.', 409);
      const chaves = await params().query<{ chave: string }>(`SELECT TOP (1) CHAVE AS chave FROM dbo.PESSOAS_CHAVE_FICHA WITH (UPDLOCK, HOLDLOCK)
        WHERE CPF = @cpf AND CHAVE IS NOT NULL AND LTRIM(RTRIM(CHAVE)) <> '' ORDER BY DATA DESC, REGISTRO DESC`);
      const qr = conteudoQr(parsed.data.cpf, chaves.recordset[0]?.chave?.trim() || null, sindicato.recordset[0].url?.trim() || null);
      const validade = parsed.data.atualizarValidade ? p.validadeNova : p.validadeAnterior;
      const cpf = parsed.data.cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
      const pdf = await deps.gerar({ nome: (p.modelo === 0 ? p.nomeSocial || p.nome : p.nome) || 'Nome não informado',
        cpf: `CPF: ${cpf}`, sangue: p.sangue || '', cidade: p.cidade || '', emissao: dataBr(p.emissao), validade: dataBr(validade),
        frente: sindicato.recordset[0].frente!, verso: sindicato.recordset[0].verso!, foto: p.foto?.length ? p.foto : null,
        qrConteudo: qr.conteudo, qrIlustrativo: qr.ilustrativo, layouts: { frente: layouts.frente, verso: layouts.verso } });
      if (request.raw.aborted || reply.raw.destroyed) throw new Error('Conexão encerrada antes da confirmação da emissão');
      await params().input('dataEmissao', deps.banco.VarChar(10), p.emissao).input('validade', deps.banco.VarChar(10), validade)
        .input('atualizar', deps.banco.Bit, parsed.data.atualizarValidade).query(`UPDATE dbo.PESSOAS SET DATAEMISCARTEIRA = CONVERT(date, @dataEmissao, 23),
          DATAVALCARTEIRA = CASE WHEN @atualizar = 1 THEN CONVERT(date, @validade, 23) ELSE DATAVALCARTEIRA END,
          CARTEIRA_IMPRESSA_POR = @login WHERE CPF = @cpf`);
      await params().input('ip', deps.banco.VarChar(50), request.ip.slice(0, 50)).query(`INSERT INTO dbo.SYS_LOGS (SIGLA_SISTEMA, USR_LOGIN, DATA_PROCESSAMENTO, HORA_PROCESSAMENTO, LOG, IP)
        VALUES ('SIF', @login, GETDATE(), GETDATE(), 'Emissão de carteirinha pelo SINDATA para CPF ' + @cpf, @ip)`);
      if (request.raw.aborted || reply.raw.destroyed) throw new Error('Conexão encerrada antes da confirmação da emissão');
      await tx.commit();
      iniciou = false;
      reply.header('Content-Disposition', 'inline; filename="carteirinha.pdf"');
      reply.header('X-QRCode-Ilustrativo', qr.ilustrativo ? 'sim' : 'nao');
      reply.header('Access-Control-Expose-Headers', 'X-QRCode-Ilustrativo');
      return reply.type('application/pdf').send(Buffer.from(pdf));
    } catch (err) {
      if (iniciou) { try { await tx.rollback(); } catch { request.log.error('Falha ao reverter emissão'); } }
      if (err instanceof FalhaEmissao) return errorResponse(reply, err.message, err.status);
      request.log.error({ err }, 'Falha ao gerar ou registrar emissão de carteirinha');
      return errorResponse(reply, 'Não foi possível confirmar a emissão. Verifique o cadastro antes de tentar novamente.', 500);
    }
  });
}
