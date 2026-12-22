import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSqlPool, sql } from '../../database/sqlserver';
import { queryReadOnly } from '../../database/readOnlyGuard';
import { photoContentType } from '../pessoas/photo-type';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { errorResponse, successResponse } from '../../shared/utils/response';
import { ladoLayoutSchema, layoutCarteirinhaSchema, modeloLayoutSchema, salvarLayoutSchema } from './layout-carteirinha.schema';

const imageColumns = {
  professor: { frente: 'IMG_CART_F_M', verso: 'IMG_CART_V_M' },
  professoraLegado: { frente: 'IMG_CART_F_F', verso: 'IMG_CART_V_F' },
  funcionario: { frente: 'IMG_CART_F_FUNC', verso: 'IMG_CART_V_FUNC' },
  direcao: { frente: 'IMG_CART_F_DIRECAO', verso: 'IMG_CART_V_DIRECAO' }
} as const;
const imageParams = z.object({ modelo: z.enum(['professor', 'professoraLegado', 'funcionario', 'direcao']), lado: z.enum(['frente', 'verso']) });

export async function modelosCarteirinhaRoutes(app: FastifyInstance) {
  app.get('/layouts/:modelo', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const params = z.object({ modelo: modeloLayoutSchema }).safeParse(request.params);
    if (!params.success) return errorResponse(reply, 'Modelo inválido.', 400);
    const pool = await getSqlPool();
    try {
      const rows = await queryReadOnly<{ lado: string; layoutJson: string; revisao: number }>(
        pool.request().input('modelo', sql.VarChar(20), params.data.modelo),
        `SELECT LADO AS lado, LAYOUT_JSON AS layoutJson, REVISAO AS revisao
         FROM dbo.SINDATA_CARTEIRINHA_LAYOUT WHERE MODELO = @modelo`
      );
      const layouts: Record<'frente' | 'verso', { layout: unknown; revisao: number }> = {
        frente: { layout: null, revisao: 0 }, verso: { layout: null, revisao: 0 }
      };
      for (const row of rows.recordset) {
        const lado = ladoLayoutSchema.safeParse(row.lado);
        const parsed = layoutCarteirinhaSchema.safeParse(JSON.parse(row.layoutJson));
        if (!lado.success || !parsed.success || !Number.isInteger(row.revisao) || row.revisao < 1) throw new Error('Configuração inválida');
        layouts[lado.data] = { layout: parsed.data, revisao: row.revisao };
      }
      return successResponse(reply, layouts);
    } catch (err) {
      request.log.error({ err }, 'Erro ao carregar configuração de carteirinha');
      return errorResponse(reply, 'Não foi possível carregar as configurações. Verifique a migração e os dados salvos.', 503);
    }
  });

  app.put('/layouts/:modelo/:lado', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const params = z.object({ modelo: modeloLayoutSchema, lado: ladoLayoutSchema }).safeParse(request.params);
    const body = salvarLayoutSchema.safeParse(request.body);
    if (!params.success || !body.success) return errorResponse(reply, 'Configuração inválida.', 400);
    const login = request.user.login;
    if (!login || login.length > 120) return errorResponse(reply, 'Usuário inválido para salvar a configuração.', 403);
    const pool = await getSqlPool();
    const sqlRequest = pool.request()
      .input('modelo', sql.VarChar(20), params.data.modelo)
      .input('lado', sql.VarChar(10), params.data.lado)
      .input('layout', sql.NVarChar(sql.MAX), JSON.stringify(body.data.layout))
      .input('usuario', sql.NVarChar(120), login)
      .input('revisao', sql.Int, body.data.revisao);
    try {
      const result = await sqlRequest.query<{ revisao: number }>(body.data.revisao === 0
        ? `INSERT INTO dbo.SINDATA_CARTEIRINHA_LAYOUT (MODELO, LADO, LAYOUT_JSON, REVISAO, ATUALIZADO_POR)
           OUTPUT inserted.REVISAO AS revisao VALUES (@modelo, @lado, @layout, 1, @usuario)`
        : `UPDATE dbo.SINDATA_CARTEIRINHA_LAYOUT SET LAYOUT_JSON = @layout, REVISAO = REVISAO + 1,
             ATUALIZADO_POR = @usuario, ATUALIZADO_EM = SYSDATETIME()
           OUTPUT inserted.REVISAO AS revisao
           WHERE MODELO = @modelo AND LADO = @lado AND REVISAO = @revisao`);
      if (!result.recordset.length) return errorResponse(reply, 'A configuração foi alterada por outro usuário. Recarregue antes de salvar.', 409);
      return successResponse(reply, { revisao: result.recordset[0].revisao }, 'Configuração salva.');
    } catch (err: any) {
      if (err?.number === 2601 || err?.number === 2627) return errorResponse(reply, 'A configuração foi alterada por outro usuário. Recarregue antes de salvar.', 409);
      request.log.error({ err }, 'Erro ao salvar configuração de carteirinha');
      return errorResponse(reply, 'Não foi possível salvar a configuração.', 503);
    }
  });

  app.get('/', { preHandler: authMiddleware }, async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const pool = await getSqlPool();
    const rows = await queryReadOnly<Record<string, number>>(pool.request(),
      `SELECT TOP (2)
        CASE WHEN DATALENGTH(IMG_CART_F_M) > 0 THEN 1 ELSE 0 END AS professorFrente,
        CASE WHEN DATALENGTH(IMG_CART_V_M) > 0 THEN 1 ELSE 0 END AS professorVerso,
        CASE WHEN DATALENGTH(IMG_CART_F_F) > 0 THEN 1 ELSE 0 END AS professoraLegadoFrente,
        CASE WHEN DATALENGTH(IMG_CART_V_F) > 0 THEN 1 ELSE 0 END AS professoraLegadoVerso,
        CASE WHEN DATALENGTH(IMG_CART_F_FUNC) > 0 THEN 1 ELSE 0 END AS funcionarioFrente,
        CASE WHEN DATALENGTH(IMG_CART_V_FUNC) > 0 THEN 1 ELSE 0 END AS funcionarioVerso,
        CASE WHEN DATALENGTH(IMG_CART_F_DIRECAO) > 0 THEN 1 ELSE 0 END AS direcaoFrente,
        CASE WHEN DATALENGTH(IMG_CART_V_DIRECAO) > 0 THEN 1 ELSE 0 END AS direcaoVerso
       FROM dbo.SINDICATO`);
    if (rows.recordset.length !== 1) return errorResponse(reply, 'É necessária uma única configuração de sindicato para consultar os modelos.', 409);
    return successResponse(reply, rows.recordset[0]);
  });

  app.get('/:modelo/:lado', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    const params = imageParams.safeParse(request.params);
    if (!params.success) return errorResponse(reply, 'Modelo ou lado inválido.', 400);
    // Column names come exclusively from the fixed map above, never from request text.
    const column = imageColumns[params.data.modelo][params.data.lado];
    const pool = await getSqlPool();
    const rows = await queryReadOnly<{ imagem: Buffer | null }>(pool.request(),
      `SELECT TOP (2) CONVERT(varbinary(max), ${column}) AS imagem FROM dbo.SINDICATO`);
    if (rows.recordset.length !== 1) return errorResponse(reply, 'É necessária uma única configuração de sindicato para consultar os modelos.', 409);
    const image = rows.recordset[0].imagem;
    if (!image?.length) return errorResponse(reply, 'Imagem não cadastrada.', 404);
    const contentType = photoContentType(image);
    if (!contentType) return errorResponse(reply, 'Formato de imagem não suportado.', 415);
    return reply.type(contentType).send(image);
  });
}
