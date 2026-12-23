import { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import type { Pessoa } from './DadosPessoa';
import type { Filiacao } from './Filiacoes';

export type PessoaResumo = { cpf: string; nome: string | null };
export type DetalhesPessoa = { pessoa: Pessoa; filiacoes: Filiacao[] };

export function useConsultaPessoas() {
  const [resultados, setResultados] = useState<PessoaResumo[]>([]);
  const [buscou, setBuscou] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [detalhes, setDetalhes] = useState<DetalhesPessoa | null>(null);
  const [operacao, setOperacao] = useState<'busca' | 'selecao' | null>(null);
  const [erro, setErro] = useState('');
  const requisicao = useRef<AbortController | null>(null);
  useEffect(() => () => requisicao.current?.abort(), []);

  async function buscar(termo: string) {
    requisicao.current?.abort();
    setErro(''); setDetalhes(null); setResultados([]); setBuscou(false); setHasMore(false);
    if (termo.trim().length < 3) { setErro('Informe pelo menos 3 caracteres do nome ou CPF.'); setOperacao(null); return; }
    const controller = new AbortController(); requisicao.current = controller; setOperacao('busca');
    try {
      const response = await api.post<{ data: { items: PessoaResumo[]; hasMore: boolean } }>('/pessoas/buscar', { termo }, { signal: controller.signal });
      if (!controller.signal.aborted) { setResultados(response.data.data.items); setHasMore(response.data.data.hasMore); setBuscou(true); }
    } catch (err: any) { if (!controller.signal.aborted) setErro(err.response?.data?.message || (err.response?.status === 403 ? 'Você não tem permissão para consultar pessoas.' : 'Não foi possível buscar pessoas.')); }
    finally { if (!controller.signal.aborted) setOperacao(null); }
  }

  async function selecionar(cpf: string) {
    requisicao.current?.abort();
    const controller = new AbortController(); requisicao.current = controller;
    setErro(''); setDetalhes(null); setOperacao('selecao');
    try {
      const response = await api.post<{ data: DetalhesPessoa }>('/pessoas/detalhar', { cpf }, { signal: controller.signal });
      if (!controller.signal.aborted) setDetalhes(response.data.data);
    } catch (err: any) { if (!controller.signal.aborted) setErro(err.response?.data?.message || (err.response?.status === 403 ? 'Você não tem permissão para consultar esta pessoa.' : 'Não foi possível carregar a pessoa.')); }
    finally { if (!controller.signal.aborted) setOperacao(null); }
  }
  return { resultados, buscou, hasMore, detalhes, operacao, erro, buscar, selecionar };
}
