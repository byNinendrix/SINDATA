import { useRef, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import type { ModeloEditavel } from './layoutCarteirinha';

export const abasCarteirinha: Array<{ id: ModeloEditavel; titulo: string }> = [
  { id: 'professor', titulo: 'Professor(a)' },
  { id: 'funcionario', titulo: 'Funcionário(a)' },
  { id: 'direcao', titulo: 'Direção/Coordenação' }
];

export function proximaAba(indice: number, tecla: string): number | null {
  if (tecla === 'ArrowRight') return (indice + 1) % abasCarteirinha.length;
  if (tecla === 'ArrowLeft') return (indice + abasCarteirinha.length - 1) % abasCarteirinha.length;
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return abasCarteirinha.length - 1;
  return null;
}

export function AbasModelosCarteirinha({ ativa, onChange }: { ativa: ModeloEditavel; onChange: (id: ModeloEditavel) => void }) {
  const botoes = useRef<Partial<Record<ModeloEditavel, HTMLButtonElement | null>>>({});
  function navegar(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const destino = proximaAba(indice, event.key);
    if (destino === null) return;
    event.preventDefault();
    const proxima = abasCarteirinha[destino].id;
    onChange(proxima);
    botoes.current[proxima]?.focus();
  }
  return <div role="tablist" aria-label="Modelo de carteirinha" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
    {abasCarteirinha.map((aba, indice) => <button key={aba.id} ref={(element) => { botoes.current[aba.id] = element; }} type="button" role="tab" id={`aba-carteirinha-${aba.id}`} aria-selected={ativa === aba.id} aria-controls={`painel-carteirinha-${aba.id}`} tabIndex={ativa === aba.id ? 0 : -1} onClick={() => onChange(aba.id)} onKeyDown={(event) => navegar(event, indice)} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 ${ativa === aba.id ? 'border-slate-900 bg-slate-900 text-white shadow-sm ring-2 ring-cyan-500 ring-offset-2' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>{ativa === aba.id && <Check size={16} aria-hidden="true" />}{aba.titulo}</button>)}
  </div>;
}
