import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSqlPool, sql } from '../../database/sqlserver';
import { queryReadOnly } from '../../database/readOnlyGuard';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { errorResponse, successResponse } from '../../shared/utils/response';

const schema = z.object({ cpf: z.string().regex(/^\d{11}$/), pagina: z.number().int().min(1).max(100000).default(1) }).strict();
const tamanhoPagina = 50;
const pessoaDisponivel = 'p.CPF = @cpf AND ISNULL(p.ANONIMIZAR, 0) = 0 AND ISNULL(p.BLOQ_DADOS, 0) = 0';
const pagina = ' OFFSET @offset ROWS FETCH NEXT @limite ROWS ONLY';
const meses = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// O acesso direto à tabela só é equivalente à view enquanto esta conservar
// exatamente a projeção sem filtros confirmada na engenharia reversa.
export function viewProcessosCompativel(definicao: string | null): boolean {
  const normalizada = (definicao ?? '').toLowerCase().replace(/[\[\]]/g, '')
    .replace(/\s+/g, ' ').replace(/\s*([.,])\s*/g, '$1').replace(/;\s*$/, '').trim();
  return normalizada === 'create view dbo.vw_pessoas_documentos_processos as select guid,id_pessoa,anexo_arquivo,anexo_descricao,anexo_data,anexo_usuario,caminho_arquivo from i9_sintese.dbo.pessoas_documentos_anexo';
}

const sqlFonteProcessos = `SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.vw_pessoas_documentos_processos')) AS definicao,
  (SELECT t.name FROM sys.columns c JOIN sys.types t ON t.user_type_id=c.user_type_id
    WHERE c.object_id=OBJECT_ID('dbo.PESSOAS') AND c.name='ID_PESSOA') AS tipoPessoa,
  (SELECT t.name FROM i9_sintese.sys.columns c JOIN i9_sintese.sys.types t ON t.user_type_id=c.user_type_id
    WHERE c.object_id=OBJECT_ID('i9_sintese.dbo.CRQ_PESSOA_FIS_JUR') AND c.name='ID_PESSOA') AS tipoCadastro,
  (SELECT t.name FROM i9_sintese.sys.columns c JOIN i9_sintese.sys.types t ON t.user_type_id=c.user_type_id
    WHERE c.object_id=OBJECT_ID('i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO') AND c.name='id_pessoa') AS tipoAnexo`;

export const classificacaoCpfProcessosSql = `CASE WHEN cadastro.quantidade=0 THEN 'sem_cadastro'
       WHEN cadastro.cpf IS NULL OR LEN(cadastro.cpf)=0 THEN 'nao_informado'
       WHEN LEN(cadastro.cpf)<>11 OR cadastro.cpf LIKE '%[^0-9]%' THEN 'formato_nao_comparavel'
       WHEN cadastro.cpf<>p.CPF THEN 'divergente' ELSE 'igual' END`;

const sqlProcessos = `SELECT pessoas.quantidade AS quantidadeSgs, cadastro.quantidade AS quantidadeProcessos,
  ${classificacaoCpfProcessosSql} AS situacaoCpf,
  a.guid AS registro, a.anexo_arquivo AS arquivo, a.anexo_descricao AS descricao, a.anexo_data AS data, a.anexo_usuario AS usuario
  FROM dbo.PESSOAS p
  OUTER APPLY (SELECT COUNT(*) AS quantidade FROM dbo.PESSOAS outra WHERE outra.ID_PESSOA=p.ID_PESSOA) pessoas
  OUTER APPLY (SELECT COUNT(*) AS quantidade,
    MAX(REPLACE(REPLACE(REPLACE(REPLACE(c.CRQ_CAD_CPFCNPJ,'.',''),'-',''),'/',''),' ','')) AS cpf
    FROM i9_sintese.dbo.CRQ_PESSOA_FIS_JUR c WHERE c.ID_PESSOA=p.ID_PESSOA) cadastro
  OUTER APPLY (SELECT x.guid,x.anexo_arquivo,x.anexo_descricao,x.anexo_data,x.anexo_usuario
    FROM i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO x
    WHERE x.id_pessoa=p.ID_PESSOA AND p.ID_PESSOA IS NOT NULL
      AND pessoas.quantidade=1 AND cadastro.quantidade<=1
    ORDER BY x.anexo_data DESC,x.guid OFFSET @offset ROWS FETCH NEXT @limite ROWS ONLY) a
  WHERE ${pessoaDisponivel}`;

type ProcessoLinha = { quantidadeSgs: number; quantidadeProcessos: number; situacaoCpf: 'igual' | 'divergente' | 'sem_cadastro' | 'nao_informado' | 'formato_nao_comparavel'; registro: string | null; arquivo: string | null; descricao: string | null; data: Date | null; usuario: string | null };

// Consultas próprias, parametrizadas e de leitura. O vínculo com a pessoa é
// feito no servidor; ID_PESSOA nunca é aceito do cliente.
export const consultasAbas: Record<string, { sql: string; usaId?: boolean }> = {
  eventos: { usaId: true, sql: `SELECT e.DESCRIMINACAO_EVENTO AS evento, x.ID_EVENTO_DESC AS codigo,
    x.QUANTIDADE AS quantidade, x.DATA_LANCAMENTO AS data, x.OBSERVACAO AS observacao
    FROM dbo.PESSOAS p JOIN dbo.PESSOAS_EVENCONV x ON x.ID_PESSOA=p.ID_PESSOA
    LEFT JOIN dbo.CAD_EVENTO_DESCRIMINACAO e ON e.ID=x.ID_EVENTO_DESC
    WHERE ${pessoaDisponivel} AND p.ID_PESSOA IS NOT NULL
    AND (SELECT COUNT(*) FROM dbo.PESSOAS outra WHERE outra.ID_PESSOA=p.ID_PESSOA)=1
    ORDER BY x.DATA_LANCAMENTO DESC, x.ID_REGISTRO DESC${pagina}` },
  cultural: { sql: `SELECT x.DATA_REGISTRO AS data, x.USUARIO_REGISTRO AS usuario, x.ATIVIDADE AS atividade,
    x.COORDENADOR AS coordenador, x.CLASSIFICACAO AS classificacao, x.ATIVO AS ativo
    FROM dbo.PESSOAS p JOIN dbo.PESSOAS_ATIVIDADE_CULTURAL x ON x.CPF=p.CPF
    WHERE ${pessoaDisponivel} ORDER BY x.SEQUENCIAL DESC${pagina}` },
  representacao: { sql: `SELECT x.COD_FUNC_REP_SIND AS codigo, f.descricao AS funcao,
    CONVERT(varchar(20), x.ID_FILIADO) AS vinculo, x.DATA_INICIO AS inicio, x.DATA_FIM AS fim, x.ANOS AS anos
    FROM dbo.PESSOAS p JOIN dbo.PESSOAS_REPRE_SINDICAL x ON x.CPF=p.CPF
    OUTER APPLY (SELECT CASE WHEN COUNT(*)=1 THEN MAX(DESCRICAO) END AS descricao
      FROM dbo.FUNCOES_REPRE_SINDICAL WHERE CODIGO=x.COD_FUNC_REP_SIND) f
    WHERE ${pessoaDisponivel} ORDER BY x.DATA_INICIO DESC, x.COD_FUNC_REP_SIND, x.ID_FILIADO${pagina}` },
  dependentes: { sql: `SELECT x.NOME AS nome, x.SEXO AS sexo, x.DATANASCIMENTO AS nascimento,
    x.GRAUPARENTESCO AS codigo, g.DESCRICAO AS parentesco
    FROM dbo.PESSOAS p JOIN dbo.DEPENDENTES x ON x.CPF=p.CPF
    LEFT JOIN dbo.GRAU_PARENTESCO g ON g.CODIGO=x.GRAUPARENTESCO
    WHERE ${pessoaDisponivel} ORDER BY x.SEQUENCIA${pagina}` },
  financeiro: { sql: `SELECT x.CODIGO_EMPRESA AS codigo, e.DESCRICAO AS ente, x.MATRICULA AS matricula,
    x.ANOCOMPETENCIA AS ano, ${meses.map((nome, i) => `SUM(CASE WHEN x.MESCOMPETENCIA=${i + 1} THEN x.valor ELSE 0 END) AS ${nome}`).join(', ')},
    SUM(CASE WHEN x.MESCOMPETENCIA BETWEEN 1 AND 12 THEN x.valor ELSE 0 END) AS total
    FROM dbo.PESSOAS p JOIN dbo.vw_consignacao_anual_professor x ON x.CPF=p.CPF
    JOIN dbo.EMPRESA e ON e.CODIGO=x.CODIGO_EMPRESA WHERE ${pessoaDisponivel}
    GROUP BY x.CODIGO_EMPRESA, e.DESCRICAO, x.MATRICULA, x.ANOCOMPETENCIA
    ORDER BY x.ANOCOMPETENCIA DESC, x.CODIGO_EMPRESA, x.MATRICULA${pagina}` },
  documentos: { sql: `SELECT a.nome_arquivo AS titulo, x.data AS data, x.usuario AS usuario, x.matricula AS matricula
    FROM dbo.PESSOAS p JOIN dbo.PESSOAS_DOCUMENTOS x ON x.cpf=p.CPF
    LEFT JOIN dbo.DOC_PADRAO_PESSOA a ON a.guid=x.guid_arquivo
    WHERE ${pessoaDisponivel} ORDER BY x.sequencial DESC${pagina}` },
  anexos: { usaId: true, sql: `SELECT x.anexo_arquivo AS arquivo, x.anexo_descricao AS descricao,
    x.anexo_data AS data, x.anexo_usuario AS usuario
    FROM dbo.PESSOAS p JOIN dbo.PESSOAS_DOCUMENTOS_ANEXO x ON x.id_pessoa=p.ID_PESSOA
    WHERE ${pessoaDisponivel} AND p.ID_PESSOA IS NOT NULL
    AND (SELECT COUNT(*) FROM dbo.PESSOAS outra WHERE outra.ID_PESSOA=p.ID_PESSOA)=1
    ORDER BY x.anexo_data DESC, x.anexo_arquivo${pagina}` },
  acessos: { sql: `SELECT x.DATA_ACESSO AS data, x.MOTIVO AS motivo
    FROM dbo.PESSOAS p JOIN dbo.SYS_LOGS_APP x ON x.CPF=p.CPF
    WHERE ${pessoaDisponivel} ORDER BY x.DATA_ACESSO DESC, x.ID_LOGS DESC${pagina}` }
};

export async function abasPessoasRoutes(app: FastifyInstance, options: { conectar?: typeof getSqlPool } = {}) {
  app.post<{ Params: { aba: string } }>('/abas/:aba', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const entrada = schema.safeParse(request.body);
    if (!entrada.success) return errorResponse(reply, 'Parâmetros de consulta inválidos.', 400);
    const { aba } = request.params;
    if (aba !== 'processos' && !Object.prototype.hasOwnProperty.call(consultasAbas, aba)) return errorResponse(reply, 'Aba não encontrada.', 404);
    try {
      const pool = await (options.conectar ?? getSqlPool)();
      const pessoa = await queryReadOnly<{ idPessoa: string | null; quantidadeId: number }>(
        pool.request().input('cpf', sql.VarChar(11), entrada.data.cpf),
        `SELECT CONVERT(varchar(20), p.ID_PESSOA) AS idPessoa,
          (SELECT COUNT(*) FROM dbo.PESSOAS outra WHERE outra.ID_PESSOA=p.ID_PESSOA) AS quantidadeId
         FROM dbo.PESSOAS p WHERE ${pessoaDisponivel}`
      );
      if (!pessoa.recordset[0]) return errorResponse(reply, 'Pessoa não encontrada ou indisponível para consulta.', 404);
      if (aba === 'processos') {
        if (!pessoa.recordset[0].idPessoa || pessoa.recordset[0].quantidadeId !== 1) {
          return errorResponse(reply, 'Consulta indisponível: identificador da pessoa ausente ou ambíguo.', 503);
        }
        const fonte = await queryReadOnly<{ definicao: string | null; tipoPessoa: string; tipoCadastro: string; tipoAnexo: string }>(pool.request(), sqlFonteProcessos);
        const metadados = fonte.recordset[0];
        if (!metadados || !viewProcessosCompativel(metadados.definicao) || [metadados.tipoPessoa, metadados.tipoCadastro, metadados.tipoAnexo].some(tipo => tipo !== 'bigint')) {
          return errorResponse(reply, 'Documentos de processos indisponíveis: a estrutura da fonte precisa ser verificada.', 503);
        }
        const resultado = await queryReadOnly<ProcessoLinha>(pool.request()
          .input('cpf', sql.VarChar(11), entrada.data.cpf)
          .input('offset', sql.Int, (entrada.data.pagina - 1) * tamanhoPagina)
          .input('limite', sql.Int, tamanhoPagina + 1), sqlProcessos);
        const primeiro = resultado.recordset[0];
        if (!primeiro) return errorResponse(reply, 'Pessoa não encontrada ou indisponível para consulta.', 404);
        if (primeiro.quantidadeSgs !== 1 || primeiro.quantidadeProcessos > 1) {
          return errorResponse(reply, 'Consulta indisponível: identificador da pessoa ambíguo entre os cadastros.', 503);
        }
        const itens = resultado.recordset.filter(item => item.registro !== null)
          .map(({ arquivo, descricao, data, usuario }) => ({ arquivo, descricao, data, usuario }));
        return successResponse(reply, { items: itens.slice(0, tamanhoPagina), hasMore: itens.length > tamanhoPagina,
          pagina: entrada.data.pagina, situacaoCpf: primeiro.situacaoCpf });
      }
      const consulta = consultasAbas[aba];
      if (consulta.usaId && (!pessoa.recordset[0].idPessoa || pessoa.recordset[0].quantidadeId !== 1)) {
        return errorResponse(reply, 'Consulta indisponível: identificador da pessoa ausente ou ambíguo.', 503);
      }
      const resultado = await queryReadOnly<Record<string, unknown>>(
        pool.request().input('cpf', sql.VarChar(11), entrada.data.cpf)
          .input('offset', sql.Int, (entrada.data.pagina - 1) * tamanhoPagina)
          .input('limite', sql.Int, tamanhoPagina + 1), consulta.sql
      );
      return successResponse(reply, { items: resultado.recordset.slice(0, tamanhoPagina), hasMore: resultado.recordset.length > tamanhoPagina, pagina: entrada.data.pagina });
    } catch {
      request.log.error({ aba }, 'Fonte de consulta de pessoas indisponível');
      return errorResponse(reply, aba === 'processos'
        ? 'Não foi possível consultar os documentos de processos. Tente novamente mais tarde.'
        : 'Não foi possível consultar esta fonte de dados. Tente novamente mais tarde.', 503);
    }
  });
}
