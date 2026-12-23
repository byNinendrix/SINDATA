import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export function FichaCadastralModal({ carregando, url, erro, mascarada, onClose }: { carregando: boolean; url: string | null; erro: string; mascarada: boolean; onClose: () => void }) {
  const ref = useFocusTrap<HTMLDivElement>(true, () => { if (!carregando) onClose(); });
  return createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6">
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="ficha-cadastral-titulo" tabIndex={-1} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col gap-4 overflow-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-3"><div><h2 id="ficha-cadastral-titulo" className="text-lg font-semibold text-slate-900">Ficha cadastral</h2><p className="mt-1 text-sm text-slate-600">Visualize o PDF e use os controles do leitor para imprimir.</p></div><button type="button" className="btn-secondary" onClick={onClose} disabled={carregando} aria-label="Fechar ficha cadastral"><X size={18} /></button></div>
      {carregando && <p role="status" className="py-8 text-sm text-slate-600">Gerando e registrando a ficha...</p>}
      {erro && <p role="alert" className="alert-error">{erro}</p>}
      {url && <>{mascarada && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">Ficha com dados mascarados conforme a permissão do usuário.</p>}
        <iframe title="PDF da ficha cadastral" src={url} tabIndex={0} className="h-[55dvh] min-h-64 w-full rounded-xl border border-slate-200 bg-slate-100" />
        <p className="text-sm text-slate-600">Se o PDF não aparecer no seu dispositivo, abra-o em outra aba para visualizar ou imprimir.</p>
        <div className="flex flex-wrap justify-end gap-2"><a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary min-h-11 gap-2"><ExternalLink size={16} aria-hidden="true" /> Abrir PDF</a><button type="button" className="btn-primary min-h-11" onClick={onClose}>Fechar</button></div></>}
      {!carregando && !url && <div className="flex justify-end"><button type="button" className="btn-secondary" onClick={onClose}>Fechar</button></div>}
    </div>
  </div>, document.body);
}
