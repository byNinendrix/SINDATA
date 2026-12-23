import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { BriefcaseBusiness, CalendarDays, FolderOpen, History, Link2, UserRound, UsersRound } from 'lucide-react';
import { proximaAbaPessoa } from './abasNavegacao';
import { AvisoCpfProcessos, mensagemSemDocumentosProcessos } from './AvisoCpfProcessos';
import { useConsultaAbaPessoa, type LinhaConsultaPessoa } from './useConsultaAbaPessoa';

type Coluna = { chave: string; titulo: string; tipo?: 'data' | 'valor' | 'ativo'; alternativa?: string };
type Aba = { id: string; titulo: string; colunas?: Coluna[] };
const col = (chave: string, titulo: string, tipo?: Coluna['tipo'], alternativa?: string): Coluna => ({ chave, titulo, tipo, alternativa });
const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const chavesMeses = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const abasPessoa: Aba[] = [
  { id: 'cadastro', titulo: 'Cadastro e filiações' },
  { id: 'eventos', titulo: 'Eventos e convênios', colunas: [col('evento', 'Evento', undefined, 'codigo'), col('quantidade', 'Quantidade'), col('data', 'Lançamento', 'data'), col('observacao', 'Observação')] },
  { id: 'cultural', titulo: 'Atividades culturais', colunas: [col('atividade', 'Atividade'), col('coordenador', 'Coordenador'), col('classificacao', 'Classificação'), col('ativo', 'Ativo', 'ativo'), col('data', 'Registro', 'data'), col('usuario', 'Usuário')] },
  { id: 'representacao', titulo: 'Representação sindical', colunas: [col('funcao', 'Função', undefined, 'codigo'), col('vinculo', 'Código do vínculo'), col('inicio', 'Início', 'data'), col('fim', 'Fim', 'data'), col('anos', 'Anos')] },
  { id: 'dependentes', titulo: 'Dependentes', colunas: [col('nome', 'Nome'), col('sexo', 'Sexo'), col('nascimento', 'Nascimento', 'data'), col('parentesco', 'Parentesco', undefined, 'codigo')] },
  { id: 'financeiro', titulo: 'Movimentação financeira', colunas: [col('ano', 'Ano'), col('ente', 'Ente', undefined, 'codigo'), col('matricula', 'Matrícula'), ...chavesMeses.map((mes, i) => col(mes, meses[i], 'valor')), col('total', 'Total', 'valor')] },
  { id: 'documentos', titulo: 'Documentos gerados', colunas: [col('titulo', 'Título'), col('data', 'Data', 'data'), col('usuario', 'Usuário'), col('matricula', 'Matrícula')] },
  { id: 'anexos', titulo: 'Documentos anexados', colunas: [col('arquivo', 'Arquivo'), col('descricao', 'Descrição'), col('data', 'Data', 'data'), col('usuario', 'Usuário')] },
  { id: 'processos', titulo: 'Documentos de processos', colunas: [col('arquivo', 'Arquivo'), col('descricao', 'Descrição'), col('data', 'Data', 'data'), col('usuario', 'Usuário')] },
  { id: 'acessos', titulo: 'Acessos ao aplicativo', colunas: [col('data', 'Data de acesso', 'data'), col('motivo', 'Motivo')] }
];

function exibir(linha: LinhaConsultaPessoa, coluna: Coluna) {
  const principal = linha[coluna.chave];
  const valor = principal == null || String(principal).trim() === '' ? (coluna.alternativa ? linha[coluna.alternativa] : null) : principal;
  if (valor === null || valor === undefined || valor === '') return '—';
  if (coluna.tipo === 'ativo') return valor === true || valor === 1 ? 'Sim' : valor === false || valor === 0 ? 'Não' : String(valor);
  if (coluna.tipo === 'valor' && typeof valor === 'number') return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  if (coluna.tipo === 'data') {
    const texto = String(valor);
    const partes = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(texto);
    if (partes) return `${partes[3]}/${partes[2]}/${partes[1]}${partes[4] ? ` ${partes[4]}:${partes[5]}` : ''}`;
  }
  return String(valor).trim() || '—';
}

function ConsultaAba({ aba, cpf }: { aba: Aba; cpf: string }) {
  const [pagina, setPagina] = useState(1);
  const { dados, erro, carregando } = useConsultaAbaPessoa(aba.id, cpf, pagina);
  return <section className="ds-card space-y-4" aria-busy={carregando}>
    <h2 className="text-lg font-semibold text-slate-900">{aba.titulo}</h2>
    {aba.id === 'financeiro' && <p className="text-sm text-slate-600">Valores agrupados por ente, matrícula e ano, conforme a fonte do SGS.</p>}
    {(aba.id === 'documentos' || aba.id === 'anexos' || aba.id === 'processos') && <p className="text-sm text-slate-600">Consulta de informações dos documentos; abertura e download não estão disponíveis nesta etapa.</p>}
    {carregando && <p role="status" className="text-sm text-slate-600">Carregando informações...</p>}
    {erro && <p role="alert" className="alert-error">{erro}</p>}
    <AvisoCpfProcessos situacao={dados?.situacaoCpf} temDocumentos={!!dados && (dados.items.length > 0 || pagina > 1)} />
    {dados && dados.items.length === 0 && <p role="status" className="text-sm text-slate-600">{aba.id === 'processos' ? mensagemSemDocumentosProcessos(dados.situacaoCpf, pagina) : 'Nenhum registro encontrado.'}</p>}
    {dados && dados.items.length > 0 && <>
      <div role="region" aria-label={`Tabela de ${aba.titulo}; role horizontalmente para ver todas as colunas`} tabIndex={0} className="max-w-full overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700">
        <table className="w-full min-w-max text-left text-sm"><thead className="bg-slate-50"><tr>{aba.colunas?.map(c => <th scope="col" key={c.chave} className="px-4 py-3 font-semibold text-slate-700">{c.titulo}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{dados.items.map((item, i) => <tr key={i}>{aba.colunas?.map(c => <td key={c.chave} className="max-w-xs whitespace-normal px-4 py-3 text-slate-800">{exibir(item, c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>}
    {dados && (dados.items.length > 0 || pagina > 1) && <nav aria-label={`Paginação de ${aba.titulo}`} className="flex flex-wrap items-center gap-3"><button type="button" className="btn-secondary" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>Anterior</button><span className="text-sm text-slate-600">Página {pagina}</span><button type="button" className="btn-secondary" disabled={!dados.hasMore} onClick={() => setPagina(p => p + 1)}>Próxima</button></nav>}
  </section>;
}

const grupos = [
  { id: 'cadastro', titulo: 'Cadastro', icone: UserRound, abas: ['cadastro'] },
  { id: 'filiacoes', titulo: 'Filiações', icone: Link2, abas: ['filiacoes'] },
  { id: 'dependentes', titulo: 'Dependentes', icone: UsersRound, abas: ['dependentes'] },
  { id: 'atuacao', titulo: 'Eventos e atuação', icone: CalendarDays, abas: ['eventos', 'cultural', 'representacao'] },
  { id: 'documentos', titulo: 'Documentos', icone: FolderOpen, abas: ['documentos', 'anexos', 'processos'] },
  { id: 'financeiro', titulo: 'Mov. financeira', icone: BriefcaseBusiness, abas: ['financeiro'] },
  { id: 'acessos', titulo: 'Acessos ao aplicativo', icone: History, abas: ['acessos'] }
];

export function AbasPessoa({ cpf, cadastro, filiacoes, quantidadeVinculos }: { cpf: string; cadastro: ReactNode; filiacoes: ReactNode; quantidadeVinculos: number }) {
  const [grupoAtivo, setGrupoAtivo] = useState('cadastro');
  const [subAbas, setSubAbas] = useState<Record<string, string>>({ atuacao: 'eventos', documentos: 'documentos' });
  const botoes = useRef<Record<string, HTMLButtonElement | null>>({});
  const secundarios = useRef<Record<string, HTMLButtonElement | null>>({});
  function navegar(event: KeyboardEvent<HTMLButtonElement>, indice: number, ids: string[], selecionar: (id: string) => void, refs: Record<string, HTMLButtonElement | null>) {
    const tecla = event.key === 'ArrowDown' ? 'ArrowRight' : event.key === 'ArrowUp' ? 'ArrowLeft' : event.key;
    const proximo = proximaAbaPessoa(indice, ids.length, tecla);
    if (proximo === null) return;
    event.preventDefault(); selecionar(ids[proximo]); refs[ids[proximo]]?.focus();
  }
  return <div className="grid min-w-0 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
    <nav aria-label="Áreas da pessoa" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Informações</p>
      <p className="px-2 pb-2 text-xs text-slate-600 lg:hidden">Deslize ou use as setas para ver todas as áreas.</p>
      <div role="tablist" aria-label="Áreas da pessoa" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {grupos.map((grupo, i) => { const Icone = grupo.icone; return <button key={grupo.id} ref={el => { botoes.current[grupo.id] = el; }} type="button" role="tab" id={`pessoa-grupo-${grupo.id}`} aria-selected={grupoAtivo === grupo.id} aria-controls={`pessoa-grupo-painel-${grupo.id}`} tabIndex={grupoAtivo === grupo.id ? 0 : -1} onClick={() => setGrupoAtivo(grupo.id)} onKeyDown={event => navegar(event, i, grupos.map(g => g.id), setGrupoAtivo, botoes.current)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 lg:w-full ${grupoAtivo === grupo.id ? 'bg-cyan-800 text-white' : 'text-slate-700 hover:bg-slate-100'}`}><Icone size={17} aria-hidden="true" className="shrink-0" /><span className="whitespace-nowrap">{grupo.titulo}</span>{grupo.id === 'filiacoes' && <span className={`ml-auto rounded-full px-2 py-0.5 text-xs ${grupoAtivo === grupo.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>{quantidadeVinculos}</span>}</button>; })}
      </div>
    </nav>
    <div className="min-w-0">
      {grupos.map(grupo => {
        const selecionada = grupo.abas.length > 1 ? (subAbas[grupo.id] ?? grupo.abas[0]) : grupo.abas[0];
        const aba = abasPessoa.find(item => item.id === selecionada);
        return <div key={grupo.id} role="tabpanel" tabIndex={0} id={`pessoa-grupo-painel-${grupo.id}`} aria-labelledby={`pessoa-grupo-${grupo.id}`} hidden={grupoAtivo !== grupo.id} className="min-w-0 space-y-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700">
          {grupo.abas.length > 1 && <div role="tablist" aria-label={grupo.titulo} className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2">{grupo.abas.map((id, i) => {
            const item = abasPessoa.find(a => a.id === id)!;
            const selecionar = (valor: string) => setSubAbas(atual => ({ ...atual, [grupo.id]: valor }));
            return <button key={id} ref={el => { secundarios.current[id] = el; }} type="button" role="tab" id={`pessoa-subaba-${id}`} aria-controls={`pessoa-subpainel-${id}`} aria-selected={selecionada === id} tabIndex={selecionada === id ? 0 : -1} onClick={() => selecionar(id)} onKeyDown={event => navegar(event, i, grupo.abas, selecionar, secundarios.current)} className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700 ${selecionada === id ? 'bg-cyan-50 text-cyan-900 ring-1 ring-cyan-700' : 'text-slate-700 hover:bg-slate-100'}`}>{item.titulo}</button>;
          })}</div>}
          {grupo.id === 'cadastro' && cadastro}
          {grupo.id === 'filiacoes' && filiacoes}
          {grupo.abas.length === 1 && grupoAtivo === grupo.id && aba && grupo.id !== 'cadastro' && <ConsultaAba key={aba.id} aba={aba} cpf={cpf} />}
          {grupo.abas.length > 1 && grupo.abas.map(id => <div key={id} role="tabpanel" tabIndex={0} id={`pessoa-subpainel-${id}`} aria-labelledby={`pessoa-subaba-${id}`} hidden={selecionada !== id} className="min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700">{grupoAtivo === grupo.id && selecionada === id && aba && <ConsultaAba key={aba.id} aba={aba} cpf={cpf} />}</div>)}
        </div>;
      })}
    </div>
  </div>;
}
