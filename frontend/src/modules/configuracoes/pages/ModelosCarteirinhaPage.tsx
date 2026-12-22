import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import api from '../../../services/api';
import { formatoReconhecido } from '../imagemModelo';
import { ConfiguradorCarteirinha } from '../ConfiguradorCarteirinha';
import { AbasModelosCarteirinha, abasCarteirinha } from '../AbasModelosCarteirinha';
import { Carteirinha } from '../../pessoas/Carteirinha';
import type { PessoaCarteirinha } from '../../pessoas/ModeloCarteirinha';
import type { ConfiguracaoModelo, LadoCarteira, LayoutCarteira, ModeloEditavel } from '../layoutCarteirinha';

type Modelo = ModeloEditavel;
type Lado = 'frente' | 'verso';
type Selecao = { url: string; nome: string };
const exemploPessoa: PessoaCarteirinha = {
  cpf: '00000000000', nome: 'Nome de exemplo', nomeSocial: null, modeloCarteira: null, temFoto: false,
  cidade: 'Cidade de exemplo', cidadeCarteirinha: 'Cidade de exemplo', sangue: 'O+',
  dataEmissaoCarteira: '2026-01-01T00:00:00.000Z', dataValidadeCarteira: '2028-01-01T00:00:00.000Z'
};
const modelos: Array<{ id: Modelo; titulo: string; descricao: string }> = [
  { id: 'professor', titulo: 'Professor(a)', descricao: 'Fundos usados pela prévia de pessoas e pelo modelo Jasper atual.' },
  { id: 'funcionario', titulo: 'Funcionário(a)', descricao: 'Fundos vinculados ao relatório de funcionário do SGS.' },
  { id: 'direcao', titulo: 'Direção/Coordenação', descricao: 'Fundos usados pelo relatório de direção e pela prévia de pessoas.' }
];

function ImagemModelo({ modelo, lado, onFundo }: { modelo: Modelo; lado: Lado; onFundo: (modelo: Modelo, lado: Lado, url: string | null) => void }) {
  const [original, setOriginal] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroOriginal, setErroOriginal] = useState('');
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const [erroSelecao, setErroSelecao] = useState('');
  const versao = useRef(0);
  const ativo = useRef(false);
  const inputId = `modelo-${modelo}-${lado}`;

  useEffect(() => {
    ativo.current = true;
    const controller = new AbortController();
    let originalUrl: string | null = null;
    api.get<Blob>(`/configuracoes/modelos-carteirinha/${modelo}/${lado}`, { responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        originalUrl = URL.createObjectURL(data);
        setOriginal(originalUrl);
      })
      .catch((err) => { if (!controller.signal.aborted) setErroOriginal(err.response?.status === 404 ? 'Nenhuma imagem cadastrada.' : 'Não foi possível carregar a imagem cadastrada.'); })
      .finally(() => { if (!controller.signal.aborted) setCarregando(false); });
    return () => { ativo.current = false; versao.current++; controller.abort(); if (originalUrl) URL.revokeObjectURL(originalUrl); };
  }, [modelo, lado]);

  useEffect(() => () => { if (selecao) URL.revokeObjectURL(selecao.url); }, [selecao]);
  useEffect(() => { onFundo(modelo, lado, selecao?.url ?? original); }, [modelo, lado, selecao, original, onFundo]);

  async function escolher(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const atual = ++versao.current;
    setErroSelecao('');
    try {
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (!ativo.current || atual !== versao.current) return;
      if (!formatoReconhecido(bytes)) { setErroSelecao('Selecione uma imagem JPEG, PNG, GIF ou WebP válida.'); return; }
      setSelecao({ url: URL.createObjectURL(file), nome: file.name });
    } catch { if (ativo.current && atual === versao.current) setErroSelecao('Não foi possível ler o arquivo selecionado.'); }
  }

  function descartar() { versao.current++; setSelecao(null); setErroSelecao(''); }
  return <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
    <h3 className="text-base font-semibold text-slate-900">{lado === 'frente' ? 'Frente' : 'Verso'}</h3>
    <div className="mt-3 space-y-2 text-sm">
      {selecao ? <p className="break-words font-medium text-amber-800" aria-live="polite">Seleção local, não salva: {selecao.nome}</p> : <p className="text-slate-600" aria-live="polite">{carregando ? 'Carregando imagem...' : original ? 'Imagem cadastrada no SGS' : erroOriginal || 'Imagem indisponível.'}</p>}
      <label htmlFor={inputId} className="form-label">Selecionar imagem para {lado}</label>
      <input id={inputId} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => void escolher(event)} className="block w-full min-w-0 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-50 file:px-3 file:py-2 file:font-semibold file:text-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600" />
      {selecao && <button type="button" className="btn-secondary" onClick={descartar}>Descartar seleção</button>}
      {erroSelecao && <p role="alert" className="alert-error">{erroSelecao}</p>}
    </div>
  </section>;
}

function EditorModelo({ modelo, fundos }: { modelo: ModeloEditavel; fundos: Partial<Record<ModeloEditavel, Partial<Record<LadoCarteira, string | null>>>> }) {
  const [previaIlustrativa, setPreviaIlustrativa] = useState(false);
  const [configuracao, setConfiguracao] = useState<ConfiguracaoModelo | null>(null);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setErro('');
    api.get<{ data: ConfiguracaoModelo }>(`/configuracoes/modelos-carteirinha/layouts/${modelo}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setConfiguracao(data.data); })
      .catch(() => { if (!controller.signal.aborted) setErro('Não foi possível carregar as configurações.'); });
    return () => controller.abort();
  }, [modelo, tentativa]);
  async function salvar(lado: LadoCarteira, layout: LayoutCarteira) {
    if (!configuracao) throw new Error('Configuração não carregada');
    const { data } = await api.put<{ data: { revisao: number } }>(`/configuracoes/modelos-carteirinha/layouts/${modelo}/${lado}`, { layout, revisao: configuracao[lado].revisao });
    setConfiguracao((atual) => atual ? { ...atual, [lado]: { layout, revisao: data.data.revisao } } : atual);
  }
  if (erro) return <section className="ds-card space-y-3"><p role="alert" className="alert-error">{erro}</p><button type="button" className="btn-secondary" onClick={() => setTentativa((valor) => valor + 1)}>Tentar novamente</button></section>;
  if (!configuracao) return <p role="status" className="ds-card text-sm text-slate-600">Carregando configuração de carteirinha...</p>;
  return <><ConfiguradorCarteirinha fundos={fundos} modelo={modelo} salvos={configuracao} onSalvar={salvar} />
    <div className="ds-card space-y-3"><p className="text-sm text-slate-600">Confira ou imprima uma prévia ilustrativa com os fundos e layouts salvos deste modelo.</p><button type="button" className="btn-secondary" onClick={() => setPreviaIlustrativa(true)}>Prévia ilustrativa de {modelos.find((item) => item.id === modelo)?.titulo}</button></div>
    {previaIlustrativa && <Carteirinha pessoa={exemploPessoa} modeloIlustrativo={modelo} onClose={() => setPreviaIlustrativa(false)} />}
  </>;
}

export function ModelosCarteirinhaPage() {
  const [abaAtiva, setAbaAtiva] = useState<ModeloEditavel>('professor');
  const [fundos, setFundos] = useState<Partial<Record<ModeloEditavel, Partial<Record<LadoCarteira, string | null>>>>>({});
  const atualizarFundo = useCallback((modelo: Modelo, lado: Lado, url: string | null) => {
    setFundos((atual) => atual[modelo]?.[lado] === url ? atual : { ...atual, [modelo]: { ...atual[modelo], [lado]: url } });
  }, []);
  return <div className="mx-auto max-w-screen-2xl space-y-6">
    <header><h1 className="text-2xl font-bold text-slate-900">Modelos de Carteirinha</h1>
      <p className="mt-1 text-sm text-slate-600">Consulte os fundos cadastrados e experimente novas imagens para cada lado.</p></header>
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Salve a configuração de cada lado para aplicá-la à prévia de pessoas. As imagens selecionadas continuam temporárias e não são gravadas.</p>
    <AbasModelosCarteirinha ativa={abaAtiva} onChange={setAbaAtiva} />
    {abasCarteirinha.map((aba) => <div key={aba.id} role="tabpanel" id={`painel-carteirinha-${aba.id}`} aria-labelledby={`aba-carteirinha-${aba.id}`} hidden={abaAtiva !== aba.id} className="space-y-6">
      <EditorModelo fundos={fundos} modelo={aba.id} />
      {modelos.filter((modelo) => modelo.id === aba.id).map((modelo) => <section key={modelo.id} className="ds-card space-y-4">
        <div><h2 className="text-lg font-semibold text-slate-900">{modelo.titulo}</h2><p className="mt-1 text-sm text-slate-600">{modelo.descricao} A prévia das imagens aparece no configurador acima.</p></div>
        <div className="grid gap-4 md:grid-cols-2">{(['frente', 'verso'] as const).map((lado) => <ImagemModelo key={lado} modelo={modelo.id} lado={lado} onFundo={atualizarFundo} />)}</div>
      </section>)}
    </div>)}
  </div>;
}
