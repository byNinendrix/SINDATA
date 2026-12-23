import { ChevronDown } from 'lucide-react';
import { codigoDescricao as codeDescription } from './codigoDescricao';

export type Filiacao = {
  idFiliado: number; codigoEmpresa: string; empresa: string | null; codigoPredio: string; predio: string | null;
  esfera: string; matricula: string; vinculo: string | null; vinculoDescricao: string | null;
  cargo: string | null; cargoDescricao: string | null; funcao: string | null; funcaoDescricao: string | null;
  profissao: string | null; profissaoDescricao: string | null; lotacao: string | null; lotacaoDescricao: string | null;
  classeSalarial: string | null; classeDescricao: string | null; nivelSalarial: string | null; nivelDescricao: string | null; cargaHoraria: string | null;
  codigoEmpresaCedido: string | null; empresaCedido: string | null; regiaoCodigo: string | null; regiao: string | null;
  situacaoCodigo: string | null; situacao: string | null; statusCodigo: string | null; status: string | null;
  associado: number | null; tempoFiliacaoSgs: string | null; periodoAfastamento: string | null;
  dataAposentadoria: string | null; autorizarInss: number | null; dataInss: string | null; numeroBeneficioInss: string | null;
  especieInssCodigo: string | null; especieInss: string | null; dataUltimaVotacao: string | null; urna: string | null;
  dataAdmissao: string | null; filiadoPor: string | null; dataFiliacao: string | null; dataDesfiliacao: string | null;
  motivoAfastamento: string | null; protocolo: string | null; contratoEncerrado: boolean | null;
  motivoNaoContribuicaoId: number | null; motivoNaoContribuicao: string | null; houveTroca: string | null;
};

function value(text: string | number | null | undefined): string { return text == null || text === '' ? '—' : String(text).trim() || '—'; }
function date(text: string | null): string {
  if (!text) return '—';
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text : parsed.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
function yesNo(value: boolean | null): string { return value === true ? 'Sim' : value === false ? 'Não' : '—'; }

function Fields({ title, fields }: { title: string; fields: Array<[string, string]> }) {
  return <section className="space-y-3"><h4 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">{title}</h4>
    <dl className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {fields.map(([label, item]) => <div key={label} className="min-w-0"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{item}</dd></div>)}
    </dl></section>;
}

export function Filiacoes({ items }: { items: Filiacao[] }) {
  if (!items.length) return <p className="text-sm text-slate-600">Esta pessoa não possui vínculos de filiação cadastrados.</p>;
  return <div className="space-y-4">{items.map((f, index) => <details key={`${f.codigoEmpresa}-${f.codigoPredio}-${f.matricula}`} className="group overflow-hidden rounded-xl border border-slate-200 bg-white">
    <summary className="filiacao-summary flex cursor-pointer items-start justify-between gap-3 bg-slate-50 px-4 py-4 text-sm text-slate-800 hover:bg-cyan-50/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 sm:px-5">
      <span className="min-w-0 space-y-1.5"><span className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-wide text-cyan-800">Vínculo {index + 1}</span><span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{f.associado === -1 ? 'Filiado' : f.associado === 0 ? 'Não filiado' : 'Filiação não determinada'}</span></span><span className="block break-words font-semibold">{value(f.empresa) !== '—' ? value(f.empresa) : value(f.codigoEmpresa)}</span><span className="block break-words text-slate-600">Matrícula {value(f.matricula)} · Prédio {value(f.predio) !== '—' ? value(f.predio) : value(f.codigoPredio)} · Esfera {value(f.esfera)}</span><span className="block break-words text-slate-600">Situação funcional: {codeDescription(f.situacaoCodigo, f.situacao)} · Sindicalização: {date(f.dataFiliacao)}</span></span>
      <ChevronDown size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-700 transition-transform group-open:rotate-180" />
    </summary>
    <div className="space-y-6 p-4 sm:p-5">
      <Fields title="Filiação e situação" fields={[
        ['Filiado', f.associado === -1 ? 'Sim' : f.associado === 0 ? 'Não' : value(f.associado)],
        ['Tempo de filiação (cálculo SGS)', value(f.tempoFiliacaoSgs)], ['Situação funcional', codeDescription(f.situacaoCodigo, f.situacao)],
        ['Status', codeDescription(f.statusCodigo, f.status)], ['Período de afastamento', value(f.periodoAfastamento)],
        ['Sindicalização', date(f.dataFiliacao)], ['Data de desfiliação', date(f.dataDesfiliacao)],
        ['Motivo de afastamento (campo SGS)', value(f.motivoAfastamento)], ['Protocolo do requerimento', value(f.protocolo)],
        ['Filiado por', value(f.filiadoPor)], ['Houve troca (código)', value(f.houveTroca)],
        ['Motivo de não contribuição sindical', codeDescription(f.motivoNaoContribuicaoId, f.motivoNaoContribuicao)]
      ]} />
      <Fields title="Vínculo e local de trabalho" fields={[
        ['Matrícula', value(f.matricula)], ['Ente público', codeDescription(f.codigoEmpresa, f.empresa)],
        ['Prédio', codeDescription(f.codigoPredio, f.predio)], ['Esfera (configuração SINDATA)', value(f.esfera)],
        ['Ente público de cessão', codeDescription(f.codigoEmpresaCedido, f.empresaCedido)], ['Região', codeDescription(f.regiaoCodigo, f.regiao)],
        ['Regime de trabalho', codeDescription(f.vinculo, f.vinculoDescricao)], ['Função', codeDescription(f.funcao, f.funcaoDescricao)],
        ['Cargo', codeDescription(f.cargo, f.cargoDescricao)], ['Formação acadêmica/profissional', codeDescription(f.profissao, f.profissaoDescricao)],
        ['Lotação', codeDescription(f.lotacao, f.lotacaoDescricao)], ['Classe salarial', codeDescription(f.classeSalarial, f.classeDescricao)],
        ['Nível de carreira', codeDescription(f.nivelSalarial, f.nivelDescricao)], ['Carga horária', value(f.cargaHoraria)],
        ['Admissão', date(f.dataAdmissao)], ['Contrato encerrado', yesNo(f.contratoEncerrado)]
      ]} />
      <Fields title="Previdência e votação" fields={[
        ['Data de aposentadoria', date(f.dataAposentadoria)], ['Autorizar INSS (valor registrado)', value(f.autorizarInss)],
        ['Data INSS', date(f.dataInss)], ['Número do benefício INSS', value(f.numeroBeneficioInss)],
        ['Espécie do benefício INSS', codeDescription(f.especieInssCodigo, f.especieInss)],
        ['Última votação', date(f.dataUltimaVotacao)], ['Número da urna', value(f.urna)]
      ]} />
    </div>
  </details>)}</div>;
}
