import type { Ref } from 'react';
import { CalendarClock, X } from 'lucide-react';

export function AlertaValidadeCarteirinha({ emitindo, erro, cancelarRef, onCancelar, onEscolher }: {
  emitindo: boolean; erro: string; cancelarRef: Ref<HTMLButtonElement>;
  onCancelar: () => void; onEscolher: (atualizarValidade: boolean) => void;
}) {
  return <div className="carteirinha-controles relative p-1 text-center sm:p-2">
    <button ref={cancelarRef} type="button" className="absolute right-0 top-0 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700 disabled:opacity-50" aria-label="Fechar e cancelar emissão" onClick={onCancelar} disabled={emitindo}><X size={19} /></button>
    <div className="mx-auto mt-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><CalendarClock size={27} aria-hidden="true" /></div>
    <h2 id="validade-titulo" className="mt-5 text-xl font-semibold text-slate-900">Deseja atualizar a validade da carteirinha?</h2>
    <p id="validade-descricao" className="mt-3 text-sm leading-6 text-slate-600">Escolha “Sim” para renovar por dois anos ou “Não” para manter a validade atual. A emissão será registrada após a geração do PDF.</p>
    {erro && <p role="alert" className="alert-error mt-4 text-left">{erro}</p>}
    {emitindo && <p role="status" className="mt-4 text-sm text-slate-600">Gerando PDF e registrando emissão...</p>}
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"><button type="button" className="btn-primary justify-center" onClick={() => onEscolher(true)} disabled={emitindo}>Sim</button><button type="button" className="btn-secondary justify-center" onClick={() => onEscolher(false)} disabled={emitindo}>Não</button></div>
    <button type="button" className="mt-4 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-700 disabled:opacity-50" onClick={onCancelar} disabled={emitindo}>Cancelar</button>
  </div>;
}
