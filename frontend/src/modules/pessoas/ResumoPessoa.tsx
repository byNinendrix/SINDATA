import { CreditCard, FileText, Fingerprint, Layers3 } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { formatCpf } from '../../utils/formatters';
import type { Pessoa } from './DadosPessoa';
import { descricaoModeloCarteira } from './modeloCarteira';
import { situacaoFiliacao } from './situacaoFiliacao';

export function ResumoPessoa({ pessoa, filiacoes, foto, onCarteirinha, onFicha }: { pessoa: Pessoa; filiacoes: ReadonlyArray<{ associado: number | null }>; foto: ReactNode; onCarteirinha: () => void; onFicha?: () => void }) {
  const resumo = useRef<HTMLElement>(null);
  useEffect(() => { resumo.current?.focus({ preventScroll: true }); }, []);
  const situacao = situacaoFiliacao(filiacoes);
  const indicador = situacao === 'filiado' ? { texto: 'FILIADO', estilo: 'border-emerald-200 bg-emerald-50 text-emerald-800' }
    : situacao === 'desfiliado' ? { texto: 'DESFILIADO', estilo: 'border-rose-200 bg-rose-50 text-rose-800' }
      : { texto: 'SITUAÇÃO NÃO DETERMINADA', estilo: 'border-slate-300 bg-slate-100 text-slate-700' };
  return <section ref={resumo} tabIndex={-1} aria-label="Pessoa selecionada" className="overflow-hidden rounded-2xl border border-cyan-100 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700">
    <div className="h-1.5 bg-gradient-to-r from-cyan-600 via-teal-500 to-cyan-100" aria-hidden="true" />
    <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
      <div className="shrink-0">{foto}</div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-wider text-cyan-800">Pessoa selecionada</span><span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${indicador.estilo}`}><span className="sr-only">Situação da filiação: </span>{indicador.texto}</span></div>
        <div><h2 className="break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl">{pessoa.nome?.trim() || 'Nome não informado'}</h2>{pessoa.nomeSocial?.trim() && <p className="mt-1 break-words text-sm text-slate-600">Nome social: {pessoa.nomeSocial}</p>}</div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><Fingerprint size={16} aria-hidden="true" />CPF {formatCpf(pessoa.cpf)}</span><span className="inline-flex items-center gap-1.5"><Layers3 size={16} aria-hidden="true" />{filiacoes.length} {filiacoes.length === 1 ? 'vínculo' : 'vínculos'}</span><span>Modelo: {descricaoModeloCarteira(pessoa.modeloCarteira)}</span></div>
      </div>
      <div className="flex flex-col gap-2 self-stretch sm:self-center">{onFicha && <button type="button" onClick={onFicha} className="btn-secondary min-h-11 justify-center gap-2"><FileText size={17} aria-hidden="true" /> Ficha cadastral</button>}<button type="button" onClick={onCarteirinha} className="btn-primary min-h-11 justify-center gap-2"><CreditCard size={17} aria-hidden="true" /> Carteirinha</button></div>
    </div>
  </section>;
}
