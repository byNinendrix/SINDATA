import { ChevronDown, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCep, formatCpf, formatTelefone } from '../../utils/formatters';
import { codigoDescricao } from './codigoDescricao';
import { descricaoModeloCarteira } from './modeloCarteira';
import { situacaoFiliacao } from './situacaoFiliacao';

type Texto = string | null;
export type Pessoa = {
  cpf: string; nome: Texto; nomeSocial: Texto; temFoto: boolean; modeloCarteira: number | null;
  idPessoa: Texto; dataNascimento: Texto; sexo: Texto; sexoDescricao: Texto; especificarGenero: Texto;
  pai: Texto; mae: Texto; naturalidade: Texto; ufNaturalidade: Texto; nacionalidade: Texto;
  rg: Texto; rgOrgao: Texto; rgUf: Texto; dataExpedicaoRg: Texto; tituloEleitor: Texto;
  estadoCivil: Texto; estadoCivilDescricao: Texto; raca: Texto; racaDescricao: Texto;
  grauInstrucao: Texto; grauInstrucaoDescricao: Texto; funcaoSindical: number | null; funcaoSindicalDescricao: Texto;
  sangue: Texto; dataObito: Texto; email: Texto; telefone: Texto; celular: Texto; celularII: Texto;
  endereco: Texto; numero: Texto; complemento: Texto; bairro: Texto; cep: Texto; cidade: Texto; estado: Texto;
  regiaoPessoaCodigo: Texto; regiaoPessoaDescricao: Texto;
  banco: Texto; bancoDescricao: Texto; agencia: Texto; digitoAgencia: Texto; conta: Texto; digitoConta: Texto;
  tipoConta: Texto; tipoPagamento: Texto; cidadeCarteirinha: Texto; dataEmissaoCarteira: Texto;
  dataValidadeCarteira: Texto; carteiraImpressaPor: Texto; dataInclusao: Texto; incluidoPor: Texto;
  dataAlteracao: Texto; alteradoPor: Texto; enviaCorrespondencia: boolean | null; enviaWhats: boolean | null;
  filiacaoWeb: boolean | null; autorizaLgpd: boolean | null; dataAutorizaLgpd: Texto;
  revogaLgpd: boolean | null; dataRevogaLgpd: Texto; dataAnonimizar: Texto; revogaAnonimizar: boolean | null;
  dataRevogaAnonimizar: Texto; dataBloqueio: Texto; revogaBloqueio: boolean | null; dataRevogaBloqueio: Texto;
};

function value(text: string | number | null | undefined) { return text == null ? '—' : String(text).trim() || '—'; }
function date(text: Texto) {
  if (!text) return '—';
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text : parsed.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
function dateTime(text: Texto) {
  if (!text) return '—';
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text : parsed.toLocaleString('pt-BR', { timeZone: 'UTC' });
}
function flag(item: boolean | null) { return item == null ? '—' : item ? 'Sim' : 'Não'; }
function pagamento(item: Texto) { return item === 'Deposito' ? 'Depósito Bancário' : value(item); }

function Campos({ title, fields }: { title?: string; fields: Array<[string, string]> }) {
  return <section className="min-w-0 space-y-3">{title && <h3 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">{title}</h3>}
    <dl className="grid min-w-0 grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {fields.map(([label, item]) => <div className="min-w-0" key={label}><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">{item}</dd></div>)}
    </dl></section>;
}

function Categoria({ title, fields }: { title: string; fields: Array<[string, string]> }) {
  return <details className="group overflow-hidden rounded-xl border border-slate-200 bg-white">
    <summary className="filiacao-summary flex cursor-pointer items-start justify-between gap-3 bg-slate-50 px-4 py-4 text-sm text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 sm:px-5">
      <span className="min-w-0 break-words font-semibold">{title}</span>
      <ChevronDown size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-700 transition-transform group-open:rotate-180" />
    </summary>
    <div className="p-4 sm:p-5"><Campos fields={fields} /></div>
  </details>;
}

export function DadosPessoa({ pessoa: p, foto, filiacoes, mostrarResumo = true }: { pessoa: Pessoa; foto: ReactNode; filiacoes: ReadonlyArray<{ associado: number | null }>; mostrarResumo?: boolean }) {
  const situacao = situacaoFiliacao(filiacoes);
  const indicador = situacao === 'filiado'
    ? { texto: 'FILIADO', cor: 'bg-emerald-100 text-emerald-900' }
    : situacao === 'desfiliado'
      ? { texto: 'DESFILIADO', cor: 'bg-red-100 text-red-900' }
      : { texto: 'SITUAÇÃO NÃO DETERMINADA', cor: 'bg-slate-100 text-slate-800' };
  return <section className="ds-card space-y-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Users size={19} /> Dados da pessoa</h2>{!mostrarResumo && <p className="mt-1 text-sm text-slate-600">Informações do cadastro principal.</p>}</div>{mostrarResumo && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${indicador.cor}`}><span className="sr-only">Situação da filiação: </span>{indicador.texto}</span>}</div>
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">{mostrarResumo && <div className="flex w-full min-w-0 flex-col items-start gap-3 sm:w-40 sm:shrink-0">
      {foto}<dl className="w-full min-w-0"><dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Modelo Carteira</dt><dd className="mt-1 break-words text-sm text-slate-900">{descricaoModeloCarteira(p.modeloCarteira)}</dd></dl>
    </div>}<div className="min-w-0 flex-1"><Campos title="Identificação" fields={[
      ['Registro nº', value(p.idPessoa)], ['Nome', value(p.nome)], ['Nome social', value(p.nomeSocial)], ['CPF', formatCpf(p.cpf)],
      ['Nascimento', date(p.dataNascimento)], ['Sexo', codigoDescricao(p.sexo, p.sexoDescricao)]
    ]} /></div></div>
    <Categoria title="Dados pessoais" fields={[
      ['Especificação de gênero', value(p.especificarGenero)],
      ['Mãe', value(p.mae)], ['Pai', value(p.pai)], ['Naturalidade', value(p.naturalidade)], ['UF de naturalidade', value(p.ufNaturalidade)],
      ['Nacionalidade', value(p.nacionalidade)], ['Estado civil', codigoDescricao(p.estadoCivil, p.estadoCivilDescricao)],
      ['Raça', codigoDescricao(p.raca, p.racaDescricao)], ['Grau de instrução', codigoDescricao(p.grauInstrucao, p.grauInstrucaoDescricao)],
      ['Função sindical', codigoDescricao(p.funcaoSindical, p.funcaoSindicalDescricao)], ['Tipo/fator sanguíneo', value(p.sangue)], ['Data de óbito', date(p.dataObito)]
    ]} />
    <Categoria title="Documentos" fields={[
      ['RG', value(p.rg)], ['Órgão emissor', value(p.rgOrgao)], ['UF do RG', value(p.rgUf)], ['Data de expedição do RG', date(p.dataExpedicaoRg)], ['Título de eleitor', value(p.tituloEleitor)]
    ]} />
    <Categoria title="Contato" fields={[
      ['E-mail', value(p.email)], ['Telefone', formatTelefone(value(p.telefone))], ['Celular/WhatsApp', formatTelefone(value(p.celular))], ['Outro celular', formatTelefone(value(p.celularII))],
      ['Envia Whats', flag(p.enviaWhats)]
    ]} />
    <Categoria title="Endereço" fields={[
          ['Endereço', value(p.endereco)], ['Número', value(p.numero)], ['Complemento', value(p.complemento)], ['Bairro', value(p.bairro)],
          ['CEP', formatCep(value(p.cep))], ['Cidade', value(p.cidade)], ['UF', value(p.estado)], ['Região da cidade', codigoDescricao(p.regiaoPessoaCodigo, p.regiaoPessoaDescricao)],
          ['Envia correspondência', flag(p.enviaCorrespondencia)]
    ]} />
    <Categoria title="Informações Bancárias" fields={[
          ['Banco', codigoDescricao(p.banco, p.bancoDescricao)], ['Agência', value(p.agencia)], ['Dígito da agência', value(p.digitoAgencia)],
          ['Conta', value(p.conta)], ['Dígito da conta', value(p.digitoConta)], ['Tipo de conta', value(p.tipoConta)], ['Tipo de pagamento', pagamento(p.tipoPagamento)]
    ]} />
    <Categoria title="Carteira e cadastro" fields={[
      ['Cidade da carteira', value(p.cidadeCarteirinha)], ['Emissão da carteira', date(p.dataEmissaoCarteira)], ['Validade da carteira', date(p.dataValidadeCarteira)],
      ['Carteira impressa por', value(p.carteiraImpressaPor)], ['Data de inclusão', date(p.dataInclusao)], ['Incluído por', value(p.incluidoPor)],
      ['Data de alteração', dateTime(p.dataAlteracao)], ['Alterado por', value(p.alteradoPor)], ['Filiação pela web', flag(p.filiacaoWeb)]
    ]} />
    <Categoria title="Registros LGPD" fields={[
      ['Autoriza LGPD', flag(p.autorizaLgpd)], ['Data da autorização', dateTime(p.dataAutorizaLgpd)], ['Revoga LGPD', flag(p.revogaLgpd)], ['Data da revogação', dateTime(p.dataRevogaLgpd)],
      ['Data de anonimização', dateTime(p.dataAnonimizar)], ['Revoga anonimização', flag(p.revogaAnonimizar)], ['Data da revogação da anonimização', dateTime(p.dataRevogaAnonimizar)],
      ['Data de bloqueio', dateTime(p.dataBloqueio)], ['Revoga bloqueio', flag(p.revogaBloqueio)], ['Data da revogação do bloqueio', dateTime(p.dataRevogaBloqueio)]
    ]} />
  </section>;
}
