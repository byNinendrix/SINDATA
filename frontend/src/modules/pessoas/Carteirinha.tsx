import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import api from '../../services/api';
import { descricaoModeloCarteira, modeloCarteiraPessoa } from './modeloCarteira';
import { ModeloCarteirinha, type ImagensCarteirinha, type PessoaCarteirinha } from './ModeloCarteirinha';
import type { ConfiguracaoModelo, ModeloEditavel } from '../configuracoes/layoutCarteirinha';
import { prepararImpressao } from './prepararImpressao';
import { layoutsParaImpressao } from './layoutImpressao';
import { AlertaValidadeCarteirinha } from './AlertaValidadeCarteirinha';
import './carteirinha.css';

const nomesModelos: Record<ModeloEditavel, string> = {
  professor: 'Professor(a)', funcionario: 'Funcionário(a)', direcao: 'Direção/Coordenação'
};

export function Carteirinha({ pessoa, onClose, modeloIlustrativo }: { pessoa: PessoaCarteirinha; onClose: () => void; modeloIlustrativo?: ModeloEditavel }) {
  const [emitindo, setEmitindo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const dialogRef = useFocusTrap<HTMLDivElement>(true, () => { if (!emitindo) { if (confirmando) cancelarConfirmacao(); else onClose(); } });
  const [imagens, setImagens] = useState<ImagensCarteirinha | null>(null);
  const [configuracao, setConfiguracao] = useState<ConfiguracaoModelo | null>(null);
  const [erro, setErro] = useState('');
  const [preparando, setPreparando] = useState(false);
  const [pdfEmitido, setPdfEmitido] = useState<string | null>(null);
  const [qrIlustrativo, setQrIlustrativo] = useState(false);
  const emissaoEmAndamento = useRef(false);
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const emitirRef = useRef<HTMLButtonElement>(null);
  const confirmouAntes = useRef(false);
  const printing = useRef(false);
  const requisicaoImpressao = useRef<AbortController | null>(null);
  const ilustrativa = modeloIlustrativo !== undefined;
  const modelo = modeloIlustrativo ?? modeloCarteiraPessoa(pessoa.modeloCarteira);

  function cancelarConfirmacao() { setErro(''); setConfirmando(false); }

  useEffect(() => {
    if (!modelo) return;
    const controller = new AbortController();
    const urls: string[] = [];
    const load = async (path: string, body?: object) => {
      const response = body
        ? await api.post<Blob>(path, body, { responseType: 'blob', signal: controller.signal })
        : await api.get<Blob>(path, { responseType: 'blob', signal: controller.signal });
      if (controller.signal.aborted) throw new Error('cancelado');
      const url = URL.createObjectURL(response.data);
      urls.push(url);
      await new Promise<void>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('imagem inválida'));
        image.src = url;
      });
      if (controller.signal.aborted) throw new Error('cancelado');
      return url;
    };
    Promise.all([
      ilustrativa ? load(`/configuracoes/modelos-carteirinha/${modelo}/frente`) : load('/pessoas/carteirinha/fundo', { cpf: pessoa.cpf, lado: 'frente' }),
      ilustrativa ? load(`/configuracoes/modelos-carteirinha/${modelo}/verso`) : load('/pessoas/carteirinha/fundo', { cpf: pessoa.cpf, lado: 'verso' }),
      pessoa.temFoto ? load('/pessoas/foto', { cpf: pessoa.cpf }).catch(() => null) : Promise.resolve(null),
      api.get<{ data: ConfiguracaoModelo }>(`/configuracoes/modelos-carteirinha/layouts/${modelo}`, { signal: controller.signal })
    ]).then(([frente, verso, foto, resposta]) => {
      if (!controller.signal.aborted) { setConfiguracao(resposta.data.data); setImagens({ frente, verso, foto }); }
    })
      .catch(() => { if (!controller.signal.aborted) setErro('Não foi possível carregar os fundos ou a configuração salva do modelo.'); });
    return () => { controller.abort(); urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [modelo, pessoa.cpf, pessoa.temFoto, ilustrativa]);

  useEffect(() => {
    const restore = () => { printing.current = false; document.body.classList.remove('imprimir-previa-carteirinha'); };
    window.addEventListener('afterprint', restore);
    return () => { requisicaoImpressao.current?.abort(); window.removeEventListener('afterprint', restore); restore(); };
  }, []);

  useEffect(() => () => { if (pdfEmitido) URL.revokeObjectURL(pdfEmitido); }, [pdfEmitido]);

  useEffect(() => {
    if (confirmando) { confirmouAntes.current = true; cancelarRef.current?.focus(); }
    else if (confirmouAntes.current) { emitirRef.current?.focus(); confirmouAntes.current = false; }
  }, [confirmando]);

  async function emitir(atualizarValidade: boolean) {
    if (emissaoEmAndamento.current || !modelo || ilustrativa) return;
    emissaoEmAndamento.current = true;
    setEmitindo(true);
    setErro('');
    try {
      const response = await api.post<Blob>('/pessoas/carteirinha/emitir', { cpf: pessoa.cpf, atualizarValidade }, { responseType: 'blob' });
      setPdfEmitido(URL.createObjectURL(response.data));
      setQrIlustrativo(response.headers['x-qrcode-ilustrativo'] === 'sim');
      setConfirmando(false);
    } catch (err: any) {
      let mensagem = 'Não foi possível confirmar a emissão. Verifique o resultado antes de tentar novamente.';
      try {
        const body = err.response?.data instanceof Blob ? JSON.parse(await err.response.data.text()) : err.response?.data;
        if (body?.message) mensagem = body.message;
      } catch { /* Mantém mensagem genérica para erros de rede. */ }
      setErro(mensagem);
    } finally { emissaoEmAndamento.current = false; setEmitindo(false); }
  }

  async function imprimir() {
    if (!imagens || !configuracao || !modelo || printing.current) return;
    printing.current = true;
    const controller = new AbortController();
    requisicaoImpressao.current = controller;
    setPreparando(true);
    setErro('');
    try {
      await prepararImpressao(async () => {
        const response = await api.get<{ data: ConfiguracaoModelo }>(`/configuracoes/modelos-carteirinha/layouts/${modelo}`, { signal: controller.signal });
        if (controller.signal.aborted) throw new Error('cancelado');
        return response.data.data;
      }, (atual) => flushSync(() => setConfiguracao(atual)), () => {
        document.body.classList.add('imprimir-previa-carteirinha');
        window.print();
      });
    } catch {
      printing.current = false;
      document.body.classList.remove('imprimir-previa-carteirinha');
      if (!controller.signal.aborted) setErro('Não foi possível carregar a configuração atual ou abrir a impressão.');
    } finally {
      if (requisicaoImpressao.current === controller) requisicaoImpressao.current = null;
      if (!controller.signal.aborted) setPreparando(false);
    }
  }

  return createPortal(<div className="carteirinha-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" onClick={() => { if (!emitindo) { if (confirmando) cancelarConfirmacao(); else onClose(); } }}>
    <div ref={dialogRef} role={confirmando ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={confirmando ? 'validade-titulo' : 'carteirinha-titulo'} aria-describedby={confirmando ? 'validade-descricao' : undefined} tabIndex={-1} onClick={(event) => event.stopPropagation()}
      className={`carteirinha-dialog max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6 ${confirmando ? 'max-w-md' : 'max-w-3xl'}`}>
      {confirmando ? <AlertaValidadeCarteirinha emitindo={emitindo} erro={erro} cancelarRef={cancelarRef} onCancelar={cancelarConfirmacao} onEscolher={(atualizar) => void emitir(atualizar)} /> : <>
      <div className="carteirinha-controles flex items-start justify-between gap-3">
        <div><h2 id="carteirinha-titulo" className="text-lg font-semibold text-slate-900">Prévia da carteirinha</h2><p className="mt-1 text-sm text-slate-600">{modeloIlustrativo ? `${nomesModelos[modeloIlustrativo]} · Dados ilustrativos` : descricaoModeloCarteira(pessoa.modeloCarteira)} · Prévia sem validade oficial e sem registro de emissão.</p></div>
        <button type="button" onClick={onClose} disabled={emitindo} className="btn-secondary" aria-label="Fechar prévia"><X size={18} /></button>
      </div>
      <p className="carteirinha-controles mt-4 text-sm text-slate-600">{ilustrativa ? 'São usados fundos e layouts salvos, com dados fictícios; escolhas temporárias e alterações não salvas não são incluídas.' : 'Esta prévia não verifica permissão de emissão ou filiação ativa e não gera códigos de autenticação. A validade e a emissão exibidas são as já registradas no cadastro.'}</p>
      {!modelo && <p role="alert" className="alert-error mt-4">Modelo não identificado. A prévia não está disponível.</p>}
      {erro && <p role="alert" className="alert-error mt-4">{erro}</p>}
      {modelo && !imagens && !erro && <p role="status" className="mt-4 text-sm text-slate-600">Carregando modelo...</p>}
      {imagens && configuracao && modelo && <ModeloCarteirinha pessoa={pessoa} imagens={imagens} layouts={layoutsParaImpressao(modelo, configuracao, ilustrativa)} />}
      {pdfEmitido && <p className="carteirinha-controles mt-4 text-sm text-emerald-800" role="status">Emissão registrada. <a href={pdfEmitido} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Abrir PDF para imprimir</a>. Fechar a impressão não cancela a emissão.{qrIlustrativo && ' O QR Code é ilustrativo e não permite validação.'}</p>}
      <div className="carteirinha-controles mt-5 flex flex-wrap justify-end gap-3"><button type="button" className="btn-secondary" onClick={onClose} disabled={emitindo}>Fechar</button><button type="button" className="btn-primary gap-2" onClick={() => void imprimir()} disabled={!imagens || !configuracao || preparando || emitindo}><Printer size={17} /> {preparando ? 'Preparando impressão...' : 'Imprimir prévia'}</button>{!ilustrativa && <button ref={emitirRef} type="button" className="btn-primary" onClick={() => { setErro(''); setConfirmando(true); }} disabled={!modelo || emitindo}>Emitir carteirinha</button>}</div>
      </>}
    </div>
  </div>, document.body);
}
