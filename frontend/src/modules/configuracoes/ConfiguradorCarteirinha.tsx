import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { QrCode, RotateCcw, Save, UserRound } from 'lucide-react';
import { campoEhTexto, campos, estiloAlinhamento, moverRetangulo, type AlinhamentoTexto, type CampoCarteira, type ConfiguracaoModelo, type LadoCarteira, type LayoutCarteira, type ModeloEditavel, type Retangulo } from './layoutCarteirinha';
import { useLayoutsCarteirinha } from './useLayoutsCarteirinha';

type Fundos = Partial<Record<ModeloEditavel, Partial<Record<LadoCarteira, string | null>>>>;
const exemplos: Record<Exclude<CampoCarteira, 'foto' | 'qr'>, string> = {
  nome: 'Nome de exemplo', sangue: 'O+', cpf: 'CPF: 000.000.000-00', cidade: 'Cidade de exemplo', emissao: '01/01/2026', validade: '01/01/2028'
};

function FundoPrevia({ url }: { url: string }) {
  const [falhou, setFalhou] = useState(false);
  return falhou
    ? <div role="status" className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-700">A imagem não pôde ser exibida.</div>
    : <img src={url} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-fill" onError={() => setFalhou(true)} />;
}

function CampoNumero({ id, label, valor, onChange }: { id: string; label: string; valor: number; onChange: (n: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  function aplicar() {
    const n = Number(texto);
    if (texto.trim() && Number.isFinite(n)) { onChange(n); setTexto(String(valor)); }
    else setTexto(String(valor));
  }
  return <div><label className="form-label !mb-1" htmlFor={id}>{label} (%)</label><input id={id} type="number" min="0" max="100" step="0.1" value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={aplicar} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="form-input min-h-11 !px-3 !py-2" /></div>;
}

export function ControleAlinhamento({ id, campo, valor, onChange }: { id: string; campo: CampoCarteira; valor: AlinhamentoTexto | undefined; onChange: (valor: AlinhamentoTexto) => void }) {
  if (!campoEhTexto(campo)) return null;
  return <div><label className="form-label !mb-1" htmlFor={id}>Alinhamento horizontal</label><select id={id} className="form-input min-h-11 !px-3 !py-2" value={valor ?? 'centro'} onChange={(e) => onChange(e.target.value as AlinhamentoTexto)}><option value="esquerda">Esquerda</option><option value="centro">Centro</option><option value="direita">Direita</option></select></div>;
}

export function ConfiguradorCarteirinha({ fundos, modelo, salvos, onSalvar }: { fundos: Fundos; modelo: ModeloEditavel; salvos?: ConfiguracaoModelo; onSalvar?: (lado: LadoCarteira, layout: LayoutCarteira) => Promise<void> }) {
  const prefixo = useId();
  const [lado, setLado] = useState<LadoCarteira>('frente');
  const [selecionado, setSelecionado] = useState<CampoCarteira>('foto');
  const { layouts, atualizar, restaurar } = useLayoutsCarteirinha(modelo, salvos);
  const [salvando, setSalvando] = useState(false);
  const [resultado, setResultado] = useState<{ texto: string; erro: boolean } | null>(null);
  const quadros = useRef<Record<LadoCarteira, HTMLDivElement | null>>({ frente: null, verso: null });
  const arraste = useRef<{ id: CampoCarteira; lado: LadoCarteira; modelo: ModeloEditavel; pointer: number; x: number; y: number; inicial: Retangulo } | null>(null);
  const atual = layouts[modelo][lado];
  const nomeCampo = campos.find((campo) => campo.id === selecionado)?.nome ?? '';
  function alterar(modeloItem: ModeloEditavel, ladoItem: LadoCarteira, campo: CampoCarteira, alteracao: Partial<Retangulo>) {
    setResultado(null);
    atualizar(modeloItem, ladoItem, campo, alteracao);
  }

  function selecionarLado(novo: LadoCarteira) {
    arraste.current = null;
    setResultado(null);
    setLado(novo);
    setSelecionado(novo === 'frente' ? 'foto' : 'cidade');
  }
  function inicioArraste(event: PointerEvent<HTMLButtonElement>, id: CampoCarteira, ladoItem: LadoCarteira) {
    if (event.pointerType !== 'touch' && event.button !== 0) return;
    setLado(ladoItem);
    setSelecionado(id);
    arraste.current = { id, lado: ladoItem, modelo, pointer: event.pointerId, x: event.clientX, y: event.clientY, inicial: layouts[modelo][ladoItem][id] };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function mover(event: PointerEvent<HTMLButtonElement>) {
    const item = arraste.current;
    const bounds = item && quadros.current[item.lado]?.getBoundingClientRect();
    if (!item || item.pointer !== event.pointerId || !bounds) return;
    const proximo = moverRetangulo(item.inicial, event.clientX - item.x, event.clientY - item.y, bounds.width, bounds.height);
    alterar(item.modelo, item.lado, item.id, { x: proximo.x, y: proximo.y });
  }
  function teclas(event: KeyboardEvent<HTMLButtonElement>, id: CampoCarteira, ladoItem: LadoCarteira) {
    const direcoes: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direcao = direcoes[event.key];
    if (!direcao) return;
    event.preventDefault();
    const passo = event.shiftKey ? 5 : 1;
    setLado(ladoItem);
    setSelecionado(id);
    const item = layouts[modelo][ladoItem][id];
    alterar(modelo, ladoItem, id, { x: item.x + direcao[0] * passo, y: item.y + direcao[1] * passo });
  }
  function alterarPropriedade(chave: 'x' | 'y' | 'largura' | 'altura', valor: number) {
    alterar(modelo, lado, selecionado, { [chave]: valor });
  }
  async function salvarConfiguracao() {
    if (!onSalvar || salvando) return;
    const ladoSalvo = lado;
    setResultado(null);
    setSalvando(true);
    try {
      await onSalvar(ladoSalvo, layouts[modelo][ladoSalvo]);
      setResultado({ texto: `Configuração ${ladoSalvo === 'frente' ? 'da frente' : 'do verso'} salva com sucesso.`, erro: false });
    } catch (err: any) {
      setResultado({ texto: err?.response?.data?.message || 'Não foi possível salvar a configuração.', erro: true });
    } finally { setSalvando(false); }
  }

  return <section className="ds-card space-y-3 !p-3 sm:!p-4" aria-labelledby={`${prefixo}-titulo`}>
    <div><h2 id={`${prefixo}-titulo`} className="text-lg font-semibold text-slate-900">Configurador visual</h2>
      <p className="mt-1 text-sm text-slate-600">Ajuste os componentes e salve o lado em edição. Os dados na carteirinha são exemplos.</p></div>
    <fieldset disabled={salvando} aria-label="Ajustes da carteirinha" className="min-w-0 space-y-3">
    <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(250px,1fr)]">
      <div className="min-w-0 space-y-2"><h3 className="font-semibold text-slate-800">Frente e verso</h3>
        <p id={`${prefixo}-ajuda`} className="text-sm text-slate-600">Os contornos mostram as áreas ajustáveis; o contorno azul indica a seleção. Arraste ou use as setas do teclado; Shift move mais. Você também pode ajustar os valores ao lado.</p>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {(['frente', 'verso'] as const).map((ladoItem) => <section key={ladoItem} className="min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2"><h4 className="text-sm font-semibold text-slate-700">{ladoItem === 'frente' ? 'Frente' : 'Verso'}</h4><button type="button" aria-pressed={lado === ladoItem} onClick={() => selecionarLado(ladoItem)} className={`min-h-11 rounded-lg px-3 py-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 ${lado === ladoItem ? 'bg-cyan-100 text-cyan-800' : 'text-slate-600 hover:bg-slate-100'}`}>{lado === ladoItem ? 'Em edição' : 'Editar lado'}</button></div>
        <div ref={(element) => { quadros.current[ladoItem] = element; }} aria-label={`Prévia ${ladoItem === 'frente' ? 'da frente' : 'do verso'}`} className="relative mx-auto w-full max-w-[280px] overflow-hidden rounded-lg border border-slate-300 bg-slate-100" style={{ aspectRatio: '859 / 541', containerType: 'inline-size' }}>
          {fundos[modelo]?.[ladoItem] ? <FundoPrevia key={fundos[modelo]?.[ladoItem]} url={fundos[modelo]?.[ladoItem] ?? ''} /> : <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-500">Fundo não disponível para este lado.</div>}
          {campos.map(({ id, nome }) => {
            const item = layouts[modelo][ladoItem][id];
            if (!item.visivel) return null;
            const ativo = lado === ladoItem && selecionado === id;
            return <button key={id} type="button" aria-label={`${nome}, ${ladoItem}. Use as setas para mover.`} aria-describedby={`${prefixo}-ajuda`} aria-pressed={ativo} title={`${nome}: selecione ou arraste`}
              onClick={() => { setLado(ladoItem); setSelecionado(id); }} onKeyDown={(e) => teclas(e, id, ladoItem)} onPointerDown={(e) => inicioArraste(e, id, ladoItem)} onPointerMove={mover} onPointerUp={() => { arraste.current = null; }} onPointerCancel={() => { arraste.current = null; }} onLostPointerCapture={() => { arraste.current = null; }}
              className={`absolute flex items-center justify-center overflow-hidden text-center font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-950 ${ativo ? 'z-20' : 'z-10'}`}
              style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.largura}%`, height: `${item.altura}%`, touchAction: 'none', cursor: 'grab', fontSize: `clamp(7px, ${Math.max(1.8, Math.min(item.altura * 0.35, 4.5))}cqw, 18px)`, lineHeight: 1.05, border: ativo ? '3px solid #1d4ed8' : '2px dashed #0f172a', backgroundColor: ativo ? '#eff6ff' : '#ffffff', boxShadow: ativo ? 'inset 0 0 0 2px #ffffff' : 'inset 0 0 0 1px #ffffff', ...(campoEhTexto(id) ? estiloAlinhamento(item.alinhamento) : {}) }}>
              {id === 'foto' ? <UserRound aria-hidden="true" className="h-3/4 max-h-20 w-auto" /> : id === 'qr' ? <QrCode aria-hidden="true" className="h-3/4 max-h-20 w-auto" /> : exemplos[id]}
            </button>;
          })}
        </div>
        </section>)}
        </div>
        <p className="text-xs text-slate-500">Foto, textos e QR Code são ilustrativos; esta tela não gera carteirinha oficial.</p>
      </div>
      <div className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <h3 className="font-semibold text-slate-900">Ajustar componente</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        <div><label className="form-label !mb-1" htmlFor={`${prefixo}-lado`}>Lado em edição</label><select id={`${prefixo}-lado`} className="form-input min-h-11 !px-3 !py-2" value={lado} onChange={(e) => selecionarLado(e.target.value as LadoCarteira)}><option value="frente">Frente</option><option value="verso">Verso</option></select></div>
        <div><label htmlFor={`${prefixo}-campo`} className="form-label !mb-1">Componente</label><select id={`${prefixo}-campo`} className="form-input min-h-11 !px-3 !py-2" value={selecionado} onChange={(e) => setSelecionado(e.target.value as CampoCarteira)}>{campos.map((campo) => <option key={campo.id} value={campo.id}>{campo.nome}</option>)}</select></div>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={atual[selecionado].visivel} onChange={(e) => alterar(modelo, lado, selecionado, { visivel: e.target.checked })} className="h-4 w-4 accent-cyan-700" /> Mostrar {nomeCampo.toLowerCase()} neste lado</label>
        <ControleAlinhamento id={`${prefixo}-alinhamento`} campo={selecionado} valor={atual[selecionado].alinhamento} onChange={(alinhamento) => alterar(modelo, lado, selecionado, { alinhamento })} />
        <p className="text-xs text-slate-600">Posição e tamanho são percentuais do lado. Confirme cada valor com Enter ou ao sair do campo.</p>
        <div className="grid grid-cols-2 gap-2">
          <CampoNumero id={`${prefixo}-x`} label="Posição horizontal" valor={atual[selecionado].x} onChange={(n) => alterarPropriedade('x', n)} />
          <CampoNumero id={`${prefixo}-y`} label="Posição vertical" valor={atual[selecionado].y} onChange={(n) => alterarPropriedade('y', n)} />
          <CampoNumero id={`${prefixo}-largura`} label="Largura" valor={atual[selecionado].largura} onChange={(n) => alterarPropriedade('largura', n)} />
          <CampoNumero id={`${prefixo}-altura`} label="Altura" valor={atual[selecionado].altura} onChange={(n) => alterarPropriedade('altura', n)} />
        </div>
        <button type="button" className="btn-secondary gap-2" onClick={() => { setResultado(null); restaurar(modelo, lado); }}><RotateCcw size={16} /> Restaurar este lado</button>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn-primary min-h-11 gap-2" onClick={() => void salvarConfiguracao()} disabled={!onSalvar || salvando}><Save size={17} />{salvando ? 'Salvando...' : 'Salvar configuração'}</button><span className="text-sm text-slate-600">Salva apenas {lado === 'frente' ? 'a frente' : 'o verso'} deste modelo.</span></div>
    </fieldset>
    {resultado && <p role={resultado.erro ? 'alert' : 'status'} className={resultado.erro ? 'alert-error' : 'alert-success'}>{resultado.texto}</p>}
  </section>;
}
