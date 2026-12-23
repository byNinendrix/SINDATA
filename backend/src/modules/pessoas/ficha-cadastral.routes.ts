import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSqlPool, sql } from '../../database/sqlserver';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { errorResponse } from '../../shared/utils/response';
import { dadosFichaCadastral, type PessoaFicha, type VinculoFicha, type DependenteFicha } from './dados-ficha-cadastral';
import { CaractereNaoSuportadoFicha, gerarPdfFichaCadastral } from './pdf-ficha-cadastral';
import { mascararFicha } from './mascara-ficha-cadastral';

const entrada = z.object({ cpf: z.string().regex(/^\d{11}$/) }).strict();
class FalhaFicha extends Error { constructor(message: string, readonly status: number) { super(message); } }
type Dependencias = { conectar: typeof getSqlPool; banco: typeof sql; gerar: typeof gerarPdfFichaCadastral };

export async function fichaCadastralRoutes(app: FastifyInstance, options?: { dependencias?: Dependencias }) {
  const deps = options?.dependencias ?? { conectar: getSqlPool, banco: sql, gerar: gerarPdfFichaCadastral };
  app.post('/ficha-cadastral', { preHandler: authMiddleware }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff');
    const parsed = entrada.safeParse(request.body);
    if (!parsed.success) return errorResponse(reply, 'Dados da pessoa inválidos.', 400);
    const login = request.user.login;
    if (!login || login.length > 30) return errorResponse(reply, 'Usuário indisponível para registrar a ficha.', 403);
    let tx: InstanceType<typeof sql.Transaction> | undefined;
    let iniciou = false;
    try {
      const pool = await deps.conectar();
      tx = new deps.banco.Transaction(pool);
      await tx.begin(deps.banco.ISOLATION_LEVEL.SERIALIZABLE);
      iniciou = true;
      const params = () => new deps.banco.Request(tx!).input('cpf', deps.banco.VarChar(11), parsed.data.cpf).input('login', deps.banco.VarChar(30), login);
      const permissao = await params().query<{ dadosCompletos: number }>(`SELECT CASE WHEN anonimizar_cpf = 0 THEN 1 ELSE 0 END AS dadosCompletos
        FROM dbo.USUARIO_PERMISSAO WITH (HOLDLOCK) WHERE usuario=@login`);
      const completos = permissao.recordset.length === 1 && permissao.recordset[0].dadosCompletos === 1;
      const pessoa = await params().query<PessoaFicha & { foto: Buffer | null }>(`SELECT p.CPF AS cpf,p.NOME AS nome,p.NOME_SOCIAL AS nomeSocial,
        p.PAI AS pai,p.MAE AS mae,p.NATURALIDADE AS naturalidade,p.NACIONALIDADE AS nacionalidade,p.RG AS rg,
        p.DATAEXPRG AS dataExpedicaoRg,p.TITULOELEITOR AS tituloEleitor,p.SEXO AS sexo,p.ENDERECO AS endereco,
        p.COMPLEMENTO AS complemento,p.BAIRRO AS bairro,p.CIDADE AS cidade,p.ESTADO AS estado,p.CEP AS cep,
        p.TELEFONE AS telefone,p.CELULAR AS celular,CONVERT(varchar(10),p.DATANASCIMENTO,103) AS nascimento,
        CASE WHEN p.DATANASCIMENTO IS NOT NULL THEN dbo.idadeextenso(p.DATANASCIMENTO,GETDATE()) END AS idade,
        civil.DESCRICAO AS estadoCivil,grau.DESCRICAO AS instrucao,raca.DESCRICAO AS raca,
        p.DATAEMISCARTEIRA AS emissaoCarteira,p.DATAVALCARTEIRA AS validadeCarteira,p.AUTORIZAEMAIL AS autorizaEmail,p.EMAIL AS email,
        CONVERT(varbinary(max),p.FOTO_IMG) AS foto FROM dbo.PESSOAS p WITH (HOLDLOCK)
        LEFT JOIN dbo.ESTADOCIVIL civil ON civil.CODIGO=p.ESTADOCIVIL
        LEFT JOIN dbo.GRAU_INSTRUCAO grau ON grau.CODIGO=p.GRAUINSTRUCAO
        LEFT JOIN dbo.RACA raca ON raca.CODIGO=p.RACA
        WHERE p.CPF=@cpf AND ISNULL(p.ANONIMIZAR,0)=0 AND ISNULL(p.BLOQ_DADOS,0)=0`);
      const p = pessoa.recordset[0];
      if (!p) throw new FalhaFicha('Pessoa não encontrada ou indisponível para consulta.', 404);
      const vinculos = await params().query<VinculoFicha>(`SELECT sf.DESCRICAO AS situacao,f.MATRICULA AS matricula,
        e.DESCRICAO AS empresa,pr.DESCRICAO AS predio,f.ASSOCIADO AS associado,
        f.DATASINDICALIZACAO AS sindicalizacao,f.DATADESFILIACAO AS desfiliacao
        FROM dbo.FILIADO f WITH (HOLDLOCK) LEFT JOIN dbo.EMPRESA e ON e.CODIGO=f.CODIGO_EMPRESA
        LEFT JOIN dbo.PREDIO pr ON pr.CODIGO_EMPRESA=f.CODIGO_EMPRESA AND pr.CODIGO=f.CODIGO_PREDIO
        LEFT JOIN dbo.SITUACAO_FILIADO sf ON sf.CODIGO=f.SITUACAO WHERE f.CPF=@cpf
        ORDER BY f.CODIGO_EMPRESA,f.CODIGO_PREDIO,f.MATRICULA`);
      const dependentes = await params().query<DependenteFicha>(`SELECT d.NOME AS nome,d.SEXO AS sexo,
        CONVERT(varchar(10),d.DATANASCIMENTO,103) AS nascimento,g.DESCRICAO AS parentesco
        FROM dbo.DEPENDENTES d WITH (HOLDLOCK) LEFT JOIN dbo.GRAU_PARENTESCO g ON g.CODIGO=d.GRAUPARENTESCO
        WHERE d.CPF=@cpf ORDER BY d.SEQUENCIA`);
      const sindicato = await params().query<{ entidade: string | null; logo: Buffer | null }>(`SELECT TOP (2) RAZAO_SOCIAL AS entidade,
        CONVERT(varbinary(max),LOGO) AS logo FROM dbo.SINDICATO WITH (HOLDLOCK)`);
      if (sindicato.recordset.length > 1) throw new FalhaFicha('Ficha indisponível: há mais de um cadastro de sindicato.', 409);
      const valores = completos ? { pessoa: p, vinculos: vinculos.recordset, dependentes: dependentes.recordset }
        : mascararFicha(p, vinculos.recordset, dependentes.recordset);
      const ficha = dadosFichaCadastral(valores.pessoa, valores.vinculos, valores.dependentes,
        sindicato.recordset[0]?.entidade ?? null, sindicato.recordset[0]?.logo ?? null, completos ? p.foto : null);
      const pdf = await deps.gerar({ ...ficha, mascarada: !completos });
      if (request.raw.aborted || reply.raw.destroyed) throw new Error('Conexão encerrada antes da confirmação');
      await params().input('ip', deps.banco.VarChar(50), request.ip.slice(0, 50)).query(`INSERT INTO dbo.SYS_LOGS
        (SIGLA_SISTEMA,USR_LOGIN,DATA_PROCESSAMENTO,HORA_PROCESSAMENTO,LOG,IP)
        VALUES ('SIF',@login,GETDATE(),GETDATE(),'Ficha cadastral gerada pelo SINDATA para CPF ' + @cpf,@ip)`);
      if (request.raw.aborted || reply.raw.destroyed) throw new Error('Conexão encerrada antes da confirmação');
      await tx.commit(); iniciou = false;
      return reply.header('Content-Disposition', 'inline; filename="ficha-cadastral.pdf"')
        .header('X-Ficha-Mascarada', completos ? 'nao' : 'sim').header('Access-Control-Expose-Headers', 'X-Ficha-Mascarada')
        .type('application/pdf').send(Buffer.from(pdf));
    } catch (err) {
      if (iniciou && tx) { try { await tx.rollback(); } catch { request.log.error('Falha ao reverter auditoria da ficha'); } }
      if (err instanceof FalhaFicha) return errorResponse(reply, err.message, err.status);
      if (err instanceof CaractereNaoSuportadoFicha) return errorResponse(reply, err.message, 422);
      request.log.error('Falha ao gerar ou registrar ficha cadastral');
      return errorResponse(reply, 'Não foi possível gerar ou registrar a ficha cadastral.', 500);
    }
  });
}
