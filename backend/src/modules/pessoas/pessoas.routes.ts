import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSqlPool, sql } from '../../database/sqlserver';
import { queryReadOnly } from '../../database/readOnlyGuard';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { errorResponse, successResponse } from '../../shared/utils/response';
import { photoContentType } from './photo-type';

const searchSchema = z.object({ termo: z.string().trim().min(3).max(100) });
const detailSchema = z.object({ cpf: z.string().regex(/^\d{11}$/) });
const cardBackgroundSchema = detailSchema.extend({ lado: z.enum(['frente', 'verso']) });

export async function pessoasRoutes(app: FastifyInstance) {
  app.post('/buscar', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const parsed = searchSchema.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'Informe ao menos 3 caracteres para a busca.', 400);

    const termo = parsed.data.termo;
    const isCpf = /^[\d.\-/\s]+$/.test(termo);
    const digits = termo.replace(/\D/g, '');
    if (isCpf && digits.length < 3) return errorResponse(reply, 'Informe ao menos 3 dígitos do CPF.', 400);
    // Escape LIKE metacharacters; all values are still bound parameters.
    const literal = (isCpf ? digits : termo).replace(/[\[\]%_~]/g, '~$&');
    const pool = await getSqlPool();
    const result = await queryReadOnly<{ cpf: string; nome: string | null }>(
      pool.request().input('termo', sql.VarChar(210), `%${literal}%`).input('isCpf', sql.Bit, isCpf),
      `SELECT TOP (51) p.CPF AS cpf, p.NOME AS nome
       FROM dbo.PESSOAS AS p
       WHERE ISNULL(p.ANONIMIZAR, 0) = 0 AND ISNULL(p.BLOQ_DADOS, 0) = 0
         AND ((@isCpf = 1 AND p.CPF LIKE @termo ESCAPE '~')
           OR (@isCpf = 0 AND p.NOME LIKE @termo ESCAPE '~'))
       ORDER BY p.NOME, p.CPF`
    );
    return successResponse(reply, { items: result.recordset.slice(0, 50), hasMore: result.recordset.length > 50 });
  });

  app.post('/detalhar', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const parsed = detailSchema.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'CPF inválido.', 400);

    const pool = await getSqlPool();
    const pessoa = await queryReadOnly(pool.request().input('cpf', sql.VarChar(11), parsed.data.cpf),
      `SELECT p.CPF AS cpf, p.NOME AS nome, p.NOME_SOCIAL AS nomeSocial,
        p.DATANASCIMENTO AS dataNascimento, p.SEXO AS sexo, g.DESCRICAO AS sexoDescricao, p.EMAIL AS email,
        p.TELEFONE AS telefone, p.CELULAR AS celular, p.CIDADE AS cidade, p.ESTADO AS estado,
        CONVERT(varchar(20), p.ID_PESSOA) AS idPessoa, p.PAI AS pai, p.MAE AS mae,
        p.NATURALIDADE AS naturalidade, p.UFNATURALIDADE AS ufNaturalidade, p.NACIONALIDADE AS nacionalidade,
        p.RG AS rg, p.RG_ORGAO AS rgOrgao, p.RG_UF AS rgUf, p.DATAEXPRG AS dataExpedicaoRg,
        p.TITULOELEITOR AS tituloEleitor, p.ESTADOCIVIL AS estadoCivil, civil.DESCRICAO AS estadoCivilDescricao,
        p.RACA AS raca, raca.DESCRICAO AS racaDescricao, p.GRAUINSTRUCAO AS grauInstrucao,
        grau.DESCRICAO AS grauInstrucaoDescricao, p.FUNCAO_SINDICATO AS funcaoSindical,
        fs.descricao AS funcaoSindicalDescricao, p.ESPECIFICAR_GENERO AS especificarGenero,
        p.SANGUE_TP_RH AS sangue, p.DAT_OBITO AS dataObito, p.CELULARII AS celularII,
        p.ENDERECO AS endereco, p.NUMERO AS numero, p.COMPLEMENTO AS complemento,
        p.BAIRRO AS bairro, p.CEP AS cep, cidade.regiaoCodigo AS regiaoPessoaCodigo,
        regiao.DESCRICAO AS regiaoPessoaDescricao,
        p.BANCO AS banco, banco.BANCO AS bancoDescricao, p.AGENCIA AS agencia,
        p.DGAGENCIA AS digitoAgencia, p.CONTA AS conta, p.DGC AS digitoConta,
        p.TIPOCONTA AS tipoConta, p.TIPO_PAGAMENTO AS tipoPagamento,
        p.CIDADE_CARTEIRINHA AS cidadeCarteirinha, p.DATAEMISCARTEIRA AS dataEmissaoCarteira,
        p.DATAVALCARTEIRA AS dataValidadeCarteira, p.CARTEIRA_IMPRESSA_POR AS carteiraImpressaPor,
        p.DATAINCLUSAO AS dataInclusao, p.INCLUIDO_POR AS incluidoPor,
        p.DATA_ALTERACAO AS dataAlteracao, p.USUARIO_ALTERACAO AS alteradoPor,
        p.ENVIA_CORRESPONDENCIA AS enviaCorrespondencia, p.ENVIA_WHATS AS enviaWhats, p.FILIACAO_WEB AS filiacaoWeb,
        p.AUTORIZA_LGPD AS autorizaLgpd, p.DATA_AUTORIZA_LGPD AS dataAutorizaLgpd,
        p.REVOGA_LGPD AS revogaLgpd, p.DATA_REVOGA_LGPD AS dataRevogaLgpd,
        p.DATA_ANONIMIZAR AS dataAnonimizar, p.REVOGA_ANONIMIZAR AS revogaAnonimizar,
        p.DATA_REVOGA_ANONIMIZAR AS dataRevogaAnonimizar, p.DATA_BLOQ_DADOS AS dataBloqueio,
        p.REVOGA_BLOQ_DADOS AS revogaBloqueio, p.DATA_REVOGA_BLOQ_DADOS AS dataRevogaBloqueio,
        p.MODELO_CARTEIRA AS modeloCarteira,
        CASE WHEN DATALENGTH(p.FOTO_IMG) > 0 THEN CAST(1 AS bit) ELSE CAST(0 AS bit) END AS temFoto
       FROM dbo.PESSOAS AS p
       LEFT JOIN dbo.GENERO AS g ON g.GENERO = p.SEXO
       LEFT JOIN dbo.BANCOS AS banco ON banco.CODIGO = p.BANCO
       LEFT JOIN dbo.ESTADOCIVIL AS civil ON civil.CODIGO = p.ESTADOCIVIL
       LEFT JOIN dbo.RACA AS raca ON raca.CODIGO = p.RACA
       LEFT JOIN dbo.GRAU_INSTRUCAO AS grau ON grau.CODIGO = p.GRAUINSTRUCAO
       OUTER APPLY (SELECT CASE WHEN COUNT(*) = 1 THEN MAX(s.DESCRICAO) END AS descricao
         FROM dbo.FUNCOES_SINDICATO AS s WHERE s.CODIGO = p.FUNCAO_SINDICATO) AS fs
       OUTER APPLY (SELECT CASE WHEN COUNT(*) = 1 THEN MAX(c.REGIAO) END AS regiaoCodigo
         FROM dbo.GLO_CIDADE AS c WHERE c.CIDADE = p.CIDADE AND c.UF = p.ESTADO) AS cidade
       LEFT JOIN dbo.REGIAO AS regiao ON regiao.CODIGO = cidade.regiaoCodigo
       WHERE p.CPF = @cpf AND ISNULL(p.ANONIMIZAR, 0) = 0 AND ISNULL(p.BLOQ_DADOS, 0) = 0`);
    if (!pessoa.recordset[0]) return errorResponse(reply, 'Pessoa não encontrada ou indisponível para consulta.', 404);

    const filiacoes = await queryReadOnly(pool.request().input('cpf', sql.VarChar(11), parsed.data.cpf),
      `SELECT f.ID_FILIADO AS idFiliado, f.CODIGO_EMPRESA AS codigoEmpresa,
        e.DESCRICAO AS empresa, f.CODIGO_PREDIO AS codigoPredio, pr.DESCRICAO AS predio,
        CASE WHEN ISNULL(cfg.ESTADUAL, 0) = 1 THEN 'Estadual' ELSE 'Municipal' END AS esfera,
        f.MATRICULA AS matricula, f.VINCULO AS vinculo, ve.DESCRICAO AS vinculoDescricao,
        f.CARGO AS cargo, ca.DESCRICAO AS cargoDescricao, f.FUNCAO AS funcao, fn.DESCRICAO AS funcaoDescricao,
        f.PROFISSAO AS profissao, pf.DESCRICAO AS profissaoDescricao,
        f.LOTACAO AS lotacao, lo.DESCRICAO AS lotacaoDescricao,
        f.CLASSESALARIAL AS classeSalarial, cl.DESCRICAO AS classeDescricao,
        f.NIVELSALARIAL AS nivelSalarial, nv.DESCRICAO AS nivelDescricao, f.CARGAHORARIA AS cargaHoraria,
        f.CODIGO_EMPRESA_CEDIDO AS codigoEmpresaCedido, ec.DESCRICAO AS empresaCedido,
        f.REGIAO AS regiaoCodigo, rg.DESCRICAO AS regiao,
        f.PERIODO_AFASTAMENTO AS periodoAfastamento, f.DATA_APOSENTADORIA AS dataAposentadoria,
        f.DESCONTAR_INSS AS autorizarInss, f.DATA_DESCONTO_INSS AS dataInss,
        f.NUMERO_BENEFICIO_INSS AS numeroBeneficioInss, f.CODIGO_ESPECIE_INSS AS especieInssCodigo,
        esp.DESCRICAO AS especieInss, f.DATAULTVOTACAO AS dataUltimaVotacao,
        f.URNA AS urna, f.DATAADMISSAO AS dataAdmissao, f.USUARIO AS filiadoPor,
        f.MOTIVODESFILIACAO AS motivoAfastamento, f.PROTOCOLO AS protocolo,
        f.CONTRATO_ENCERRADO AS contratoEncerrado, f.ID_MOTIVO_NAO_CONTRIBUICAO AS motivoNaoContribuicaoId,
        mnc.DESCRICAO AS motivoNaoContribuicao, f.ALTFILIACAO AS houveTroca,
        CASE WHEN f.DATADESFILIACAO IS NULL THEN dbo.idadeextenso(f.DATASINDICALIZACAO, GETDATE())
          ELSE dbo.idadeextenso(GETDATE(), GETDATE()) END AS tempoFiliacaoSgs,
        f.SITUACAO AS situacaoCodigo, sf.DESCRICAO AS situacao,
        f.STATUS AS statusCodigo, st.DESCRICAO AS status, f.ASSOCIADO AS associado,
        f.DATASINDICALIZACAO AS dataFiliacao, f.DATADESFILIACAO AS dataDesfiliacao
       FROM dbo.FILIADO AS f
       LEFT JOIN dbo.EMPRESA AS e ON e.CODIGO = f.CODIGO_EMPRESA
       LEFT JOIN dbo.PREDIO AS pr ON pr.CODIGO_EMPRESA = f.CODIGO_EMPRESA AND pr.CODIGO = f.CODIGO_PREDIO
       LEFT JOIN dbo.SINDATA_CONFIG_PREDIO_ENTE_PUBLICO AS cfg
         ON cfg.CODIGO_EMPRESA = f.CODIGO_EMPRESA AND cfg.CODIGO_PREDIO = f.CODIGO_PREDIO
       LEFT JOIN dbo.SITUACAO_FILIADO AS sf ON sf.CODIGO = f.SITUACAO
       LEFT JOIN dbo.STATUS_FILIADO AS st ON st.CODIGO = f.STATUS
       LEFT JOIN dbo.EMPRESA AS ec ON ec.CODIGO = f.CODIGO_EMPRESA_CEDIDO
       LEFT JOIN dbo.REGIAO AS rg ON rg.CODIGO = f.REGIAO
       LEFT JOIN dbo.FUNCOES AS fn ON fn.CODIGO = f.FUNCAO
       LEFT JOIN dbo.CARGO AS ca ON ca.CODIGO = f.CARGO
       LEFT JOIN dbo.PROFISSAO AS pf ON pf.CODIGO = f.PROFISSAO
       LEFT JOIN dbo.VINCULO_EMPREGATICIO AS ve ON ve.CODIGO = f.VINCULO
       LEFT JOIN dbo.LOTACAO AS lo ON lo.CODIGO = f.LOTACAO
       LEFT JOIN dbo.CLASSE AS cl ON cl.CODIGO = f.CLASSESALARIAL
       LEFT JOIN dbo.NIVEL AS nv ON nv.CODIGO = f.NIVELSALARIAL
       LEFT JOIN dbo.CAD_ESPECIE_INSS AS esp ON esp.CODIGO = f.CODIGO_ESPECIE_INSS
       LEFT JOIN dbo.MOTIVONAOCONTRIBUICAOSINDICAL AS mnc ON mnc.ID = f.ID_MOTIVO_NAO_CONTRIBUICAO
       WHERE f.CPF = @cpf
       ORDER BY f.CODIGO_EMPRESA, f.CODIGO_PREDIO, f.MATRICULA`);
    return successResponse(reply, { pessoa: pessoa.recordset[0], filiacoes: filiacoes.recordset });
  });

  app.post('/carteirinha/fundo', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    const parsed = cardBackgroundSchema.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'Dados da prévia inválidos.', 400);
    const pool = await getSqlPool();
    const result = await queryReadOnly<{ fundo: Buffer | null }>(
      pool.request().input('cpf', sql.VarChar(11), parsed.data.cpf).input('lado', sql.VarChar(6), parsed.data.lado),
      `SELECT TOP (2) CONVERT(varbinary(max), CASE
         WHEN p.MODELO_CARTEIRA = 0 AND @lado = 'frente' THEN s.IMG_CART_F_M
         WHEN p.MODELO_CARTEIRA = 0 AND @lado = 'verso' THEN s.IMG_CART_V_M
         WHEN p.MODELO_CARTEIRA = 1 AND @lado = 'frente' THEN s.IMG_CART_F_DIRECAO
         WHEN p.MODELO_CARTEIRA = 1 AND @lado = 'verso' THEN s.IMG_CART_V_DIRECAO
         ELSE NULL END) AS fundo
       FROM dbo.PESSOAS AS p CROSS JOIN dbo.SINDICATO AS s
       WHERE p.CPF = @cpf AND ISNULL(p.ANONIMIZAR, 0) = 0 AND ISNULL(p.BLOQ_DADOS, 0) = 0`
    );
    if (result.recordset.length !== 1) return errorResponse(reply, 'Modelo da prévia indisponível.', 404);
    const background = result.recordset[0].fundo;
    if (!background?.length) return errorResponse(reply, 'Imagem do modelo indisponível.', 404);
    const contentType = photoContentType(background);
    if (!contentType) return errorResponse(reply, 'Formato de imagem do modelo não suportado.', 415);
    return reply.type(contentType).send(background);
  });

  app.post('/foto', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    const parsed = detailSchema.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'CPF inválido.', 400);
    const pool = await getSqlPool();
    const result = await queryReadOnly<{ foto: Buffer | null }>(
      pool.request().input('cpf', sql.VarChar(11), parsed.data.cpf),
      `SELECT CONVERT(varbinary(max), p.FOTO_IMG) AS foto FROM dbo.PESSOAS AS p
       WHERE p.CPF = @cpf AND ISNULL(p.ANONIMIZAR, 0) = 0 AND ISNULL(p.BLOQ_DADOS, 0) = 0`
    );
    const photo = result.recordset[0]?.foto;
    if (!photo?.length) return errorResponse(reply, 'Foto não disponível.', 404);
    const contentType = photoContentType(photo);
    if (!contentType) return errorResponse(reply, 'Formato de foto não suportado.', 415);
    return reply.type(contentType).send(photo);
  });
}
