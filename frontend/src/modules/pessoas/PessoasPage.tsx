import { useEffect, useRef, useState } from 'react';
import { Filiacoes } from './Filiacoes';
import { DadosPessoa, type Pessoa } from './DadosPessoa';
import { FotoPessoa } from './FotoPessoa';
import { Carteirinha } from './Carteirinha';
import { AbasPessoa } from './AbasPessoa';
import { ResumoPessoa } from './ResumoPessoa';
import { BuscaPessoa } from './BuscaPessoa';
import { useConsultaPessoas } from './useConsultaPessoas';
import { FichaCadastralModal } from './FichaCadastralModal';
import api from '../../services/api';

function CarteirinhaPessoa({ pessoa, filiacoes }: { pessoa: Pessoa; filiacoes: Parameters<typeof ResumoPessoa>[0]['filiacoes'] }) {
  const [aberta, setAberta] = useState(false);
  const [fichaAberta, setFichaAberta] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [fichaUrl, setFichaUrl] = useState<string | null>(null);
  const [fichaErro, setFichaErro] = useState('');
  const [mascarada, setMascarada] = useState(false);
  const emAndamento = useRef(false);
  useEffect(() => () => { if (fichaUrl) URL.revokeObjectURL(fichaUrl); }, [fichaUrl]);
  async function gerarFicha() {
    if (emAndamento.current) return;
    emAndamento.current = true; setFichaAberta(true); setGerando(true); setFichaErro(''); setFichaUrl(null);
    try {
      const resposta = await api.post<Blob>('/pessoas/ficha-cadastral', { cpf: pessoa.cpf }, { responseType: 'blob' });
      setFichaUrl(URL.createObjectURL(resposta.data)); setMascarada(resposta.headers['x-ficha-mascarada'] === 'sim');
    } catch (erro: any) {
      let mensagem = 'N?o foi poss?vel gerar a ficha cadastral.';
      try { const corpo = erro.response?.data instanceof Blob ? JSON.parse(await erro.response.data.text()) : erro.response?.data; if (corpo?.message) mensagem = corpo.message; } catch { /* Mant?m a mensagem gen?rica. */ }
      setFichaErro(mensagem);
    } finally { emAndamento.current = false; setGerando(false); }
  }
  return <>
    <ResumoPessoa pessoa={pessoa} filiacoes={filiacoes} foto={<FotoPessoa cpf={pessoa.cpf} temFoto={pessoa.temFoto} />} onCarteirinha={() => setAberta(true)} onFicha={() => void gerarFicha()} />
    {aberta && <Carteirinha pessoa={pessoa} onClose={() => setAberta(false)} />}
    {fichaAberta && <FichaCadastralModal carregando={gerando} url={fichaUrl} erro={fichaErro} mascarada={mascarada} onClose={() => { setFichaAberta(false); setFichaUrl(null); }} />}
  </>;
}

export function PessoasPage() {
  const consulta = useConsultaPessoas();
  const { detalhes } = consulta;
  return <div className="mx-auto max-w-screen-2xl space-y-5 sm:space-y-6">
    <header><p className="mb-1 text-xs font-bold uppercase tracking-wider text-cyan-800">Consulta de cadastro</p><h1 className="text-2xl font-bold text-slate-900">Pessoas e filiações</h1><p className="mt-1 text-sm text-slate-600">Encontre uma pessoa e explore suas informações e seus vínculos.</p></header>
    <BuscaPessoa resultados={consulta.resultados} buscou={consulta.buscou} hasMore={consulta.hasMore} selecionado={detalhes?.pessoa.cpf} operacao={consulta.operacao} erro={consulta.erro} onBuscar={termo => void consulta.buscar(termo)} onSelecionar={cpf => void consulta.selecionar(cpf)} />
    {detalhes && <div key={detalhes.pessoa.cpf} className="space-y-5">
      <CarteirinhaPessoa pessoa={detalhes.pessoa} filiacoes={detalhes.filiacoes} />
      <AbasPessoa cpf={detalhes.pessoa.cpf} quantidadeVinculos={detalhes.filiacoes.length}
        cadastro={<DadosPessoa pessoa={detalhes.pessoa} filiacoes={detalhes.filiacoes} foto={null} mostrarResumo={false} />}
        filiacoes={<section className="ds-card"><div className="mb-5"><h2 className="text-lg font-semibold text-slate-900">Vínculos de filiação</h2><p className="mt-1 text-sm text-slate-600">{detalhes.filiacoes.length === 1 ? '1 vínculo encontrado' : `${detalhes.filiacoes.length} vínculos encontrados`}. Selecione um vínculo para consultar seus detalhes.</p></div><Filiacoes items={detalhes.filiacoes} /></section>} />
    </div>}
  </div>;
}
