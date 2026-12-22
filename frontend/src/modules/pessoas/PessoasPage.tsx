import { useState, type FormEvent } from 'react';
import { CreditCard, Search } from 'lucide-react';
import api from '../../services/api';
import { formatCpf } from '../../utils/formatters';
import { Filiacoes, type Filiacao } from './Filiacoes';
import { DadosPessoa, type Pessoa } from './DadosPessoa';
import { FotoPessoa } from './FotoPessoa';
import { Carteirinha } from './Carteirinha';

type PessoaResumo = { cpf: string; nome: string | null };
type Detalhes = { pessoa: Pessoa; filiacoes: Filiacao[] };

function value(text: string | number | null | undefined) { return text == null || text === '' ? '—' : String(text).trim() || '—'; }

function FotoECarteirinha({ pessoa }: { pessoa: Pessoa }) {
  const [aberta, setAberta] = useState(false);
  return <><FotoPessoa cpf={pessoa.cpf} temFoto={pessoa.temFoto} />
    <button type="button" className="btn-secondary w-full justify-center gap-2" onClick={() => setAberta(true)}><CreditCard size={17} /> Carteirinha</button>
    {aberta && <Carteirinha pessoa={pessoa} onClose={() => setAberta(false)} />}
  </>;
}

export function PessoasPage() {
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<PessoaResumo[]>([]);
  const [buscou, setBuscou] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [detalhes, setDetalhes] = useState<Detalhes | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function buscar(event: FormEvent) {
    event.preventDefault();
    setError(''); setDetalhes(null); setResultados([]); setBuscou(false); setHasMore(false);
    if (termo.trim().length < 3) { setError('Informe pelo menos 3 caracteres do nome ou CPF.'); return; }
    setLoading(true);
    try {
      const response = await api.post<{ data: { items: PessoaResumo[]; hasMore: boolean } }>('/pessoas/buscar', { termo });
      setResultados(response.data.data.items); setHasMore(response.data.data.hasMore); setBuscou(true);
    } catch (err: any) { setError(err.response?.data?.message || 'Não foi possível buscar pessoas.'); }
    finally { setLoading(false); }
  }

  async function selecionar(cpf: string) {
    setError(''); setDetalhes(null); setLoading(true);
    try {
      const response = await api.post<{ data: Detalhes }>('/pessoas/detalhar', { cpf });
      setDetalhes(response.data.data);
    } catch (err: any) { setError(err.response?.data?.message || 'Não foi possível carregar a pessoa.'); }
    finally { setLoading(false); }
  }

  return <div className="mx-auto max-w-screen-2xl space-y-6">
    <header><h1 className="text-2xl font-bold text-slate-900">Pessoas e filiações</h1><p className="mt-1 text-sm text-slate-600">Pesquise uma pessoa para consultar seus dados e vínculos.</p></header>
    <section className="ds-card space-y-4">
      <form onSubmit={buscar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1"><label htmlFor="pessoa-busca" className="form-label">Nome ou CPF</label><input id="pessoa-busca" className="form-input" value={termo} onChange={(event) => setTermo(event.target.value)} onBlur={() => setTermo(formatCpf(termo))} maxLength={100} placeholder="Digite o nome ou CPF" /></div>
        <button className="btn-primary justify-center gap-2" disabled={loading} type="submit"><Search size={17} />{loading ? 'Consultando...' : 'Pesquisar'}</button>
      </form>
      {error && <p role="alert" className="alert-error">{error}</p>}
      {buscou && !resultados.length && <p className="text-sm text-slate-600">Nenhuma pessoa encontrada.</p>}
      {resultados.length > 0 && <div><p className="mb-2 text-sm text-slate-600">Selecione uma pessoa{hasMore ? ' — exibindo os primeiros 50 resultados; refine a busca.' : '.'}</p><ul className="max-h-64 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200">{resultados.map((item) => <li key={item.cpf}><button type="button" disabled={loading} onClick={() => void selecionar(item.cpf)} className="flex w-full flex-wrap justify-between gap-2 px-4 py-3 text-left text-sm hover:bg-cyan-50 disabled:opacity-60"><span className="font-medium text-slate-800">{value(item.nome)}</span><span className="text-slate-500">{formatCpf(item.cpf)}</span></button></li>)}</ul></div>}
    </section>
    {detalhes && <>
      <DadosPessoa pessoa={detalhes.pessoa} filiacoes={detalhes.filiacoes} foto={<FotoECarteirinha key={detalhes.pessoa.cpf} pessoa={detalhes.pessoa} />} />
      <section className="ds-card"><div className="mb-4"><h2 className="text-lg font-semibold text-slate-900">Vínculos de filiação</h2><p className="mt-1 text-sm text-slate-600">{detalhes.filiacoes.length} vínculo(s) encontrado(s).</p></div>
        <Filiacoes key={detalhes.pessoa.cpf} items={detalhes.filiacoes} />
      </section>
    </>}
  </div>;
}
