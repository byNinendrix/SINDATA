import { useEffect, useState } from 'react';
import api from '../../services/api';
import type { SituacaoCpfProcessos } from './AvisoCpfProcessos';

export type LinhaConsultaPessoa = Record<string, string | number | boolean | null>;
export type ResultadoAbaPessoa = { items: LinhaConsultaPessoa[]; hasMore: boolean; situacaoCpf?: SituacaoCpfProcessos };

export function useConsultaAbaPessoa(aba: string, cpf: string, pagina: number) {
  const [dados, setDados] = useState<ResultadoAbaPessoa | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  useEffect(() => {
    const controlador = new AbortController();
    setDados(null); setErro(''); setCarregando(true);
    api.post<{ data: ResultadoAbaPessoa }>(`/pessoas/abas/${aba}`, { cpf, pagina }, { signal: controlador.signal })
      .then((res) => { if (!controlador.signal.aborted) setDados(res.data.data); })
      .catch((err) => { if (!controlador.signal.aborted) setErro(err.response?.data?.message || (err.response?.status === 403 ? 'Você não tem permissão para consultar estas informações.' : 'Não foi possível carregar esta consulta.')); })
      .finally(() => { if (!controlador.signal.aborted) setCarregando(false); });
    return () => controlador.abort();
  }, [aba, cpf, pagina]);
  return { dados, erro, carregando };
}
