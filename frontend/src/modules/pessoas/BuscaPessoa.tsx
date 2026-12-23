import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, Search, UserRoundSearch } from 'lucide-react';
import { formatCpf } from '../../utils/formatters';
import type { PessoaResumo } from './useConsultaPessoas';

export function BuscaPessoa({ resultados, buscou, hasMore, selecionado, operacao, erro, onBuscar, onSelecionar }: {
  resultados: PessoaResumo[]; buscou: boolean; hasMore: boolean; selecionado?: string; operacao: 'busca' | 'selecao' | null; erro: string;
  onBuscar: (termo: string) => void; onSelecionar: (cpf: string) => void;
}) {
  const [termo, setTermo] = useState('');
  const [resultadosAbertos, setResultadosAbertos] = useState(true);
  useEffect(() => { if (selecionado) setResultadosAbertos(false); }, [selecionado]);
  function buscar(event: FormEvent) { event.preventDefault(); setResultadosAbertos(true); onBuscar(termo); }
  return <section aria-labelledby="pesquisa-pessoas-titulo" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-4 flex items-start gap-3"><span className="rounded-xl bg-cyan-50 p-2 text-cyan-800"><UserRoundSearch size={19} aria-hidden="true" /></span><div><h2 id="pesquisa-pessoas-titulo" className="font-semibold text-slate-900">Localizar pessoa</h2><p className="mt-0.5 text-sm text-slate-600">Pesquise pelo nome ou CPF para consultar o cadastro.</p></div></div>
    <form onSubmit={buscar} className="flex flex-col gap-3 sm:flex-row sm:items-end"><div className="min-w-0 flex-1"><label htmlFor="pessoa-busca" className="form-label">Nome ou CPF</label><input id="pessoa-busca" className="form-input" value={termo} onChange={e => setTermo(e.target.value)} onBlur={() => setTermo(formatCpf(termo))} maxLength={100} placeholder="Digite o nome ou CPF" /></div><button className="btn-primary min-h-11 justify-center gap-2" disabled={!!operacao} type="submit"><Search size={17} aria-hidden="true" />{operacao === 'busca' ? 'Pesquisando...' : 'Pesquisar'}</button></form>
    {erro && <p role="alert" className="alert-error mt-4">{erro}</p>}
    {operacao === 'selecao' && <p role="status" className="mt-4 text-sm text-slate-600">Carregando cadastro...</p>}
    {buscou && !resultados.length && <p role="status" className="mt-4 text-sm text-slate-600">Nenhuma pessoa encontrada. Tente outro nome ou CPF.</p>}
    {resultados.length > 0 && <div className="mt-4"><button type="button" aria-expanded={resultadosAbertos} aria-controls="resultados-pessoas" onClick={() => setResultadosAbertos(a => !a)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50"><span>{selecionado ? 'Resultados da pesquisa · trocar pessoa' : 'Selecione uma pessoa'} <span className="font-normal text-slate-500">({resultados.length}{hasMore ? '+' : ''})</span></span><ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${resultadosAbertos ? 'rotate-180' : ''}`} /></button>
      <div id="resultados-pessoas" hidden={!resultadosAbertos}>{hasMore && <p className="mb-2 text-sm text-slate-600">Exibindo os primeiros 50 resultados; refine a busca.</p>}<ul className="max-h-64 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200">{resultados.map(item => <li key={item.cpf}><button type="button" disabled={!!operacao} onClick={() => onSelecionar(item.cpf)} className={`flex min-h-11 w-full flex-wrap justify-between gap-2 px-4 py-3 text-left text-sm hover:bg-cyan-50 disabled:opacity-60 ${selecionado === item.cpf ? 'bg-cyan-50 font-semibold text-cyan-900' : 'text-slate-800'}`}><span className="break-words">{item.nome?.trim() || 'Nome não informado'}{selecionado === item.cpf && <span className="ml-2 text-xs">(selecionada)</span>}</span><span className="text-slate-600">{formatCpf(item.cpf)}</span></button></li>)}</ul></div>
    </div>}
  </section>;
}
