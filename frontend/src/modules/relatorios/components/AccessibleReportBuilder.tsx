import { useState } from 'react';
import type { ReportTableMetadata } from '../types/reportBuilder.types';

type FieldRef = { tableId: string; fieldId: string };
export function AccessibleReportBuilder({ tables, selectedFields, onToggleField, onCreateRelation }: {
  tables: ReportTableMetadata[]; selectedFields: string[]; onToggleField: (key: string) => void;
  onCreateRelation: (source: FieldRef, target: FieldRef) => void;
}) {
  const [sourceTable, setSourceTable] = useState('');
  const [sourceField, setSourceField] = useState('');
  const [targetTable, setTargetTable] = useState('');
  const [targetField, setTargetField] = useState('');
  const source = tables.find((table) => table.id === sourceTable);
  const target = tables.find((table) => table.id === targetTable);
  const canConnect = Boolean(source && target && source.id !== target.id && source.fields.some(f => f.id === sourceField) && target.fields.some(f => f.id === targetField));
  return <article className="ds-card space-y-4">
    <div><h3 className="text-base font-semibold text-slate-900">Campos e ligações sem arrastar</h3><p className="mt-1 text-sm text-slate-600">Selecione campos e conecte tabelas usando teclado, toque ou mouse.</p></div>
    {tables.length === 0 ? <p className="text-sm text-slate-600">Selecione uma tabela para começar.</p> : <details>
      <summary className="cursor-pointer rounded-md py-2 font-medium text-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600">Escolher campos do relatório</summary>
      <div className="space-y-3">{tables.map(table => <fieldset key={table.id} className="rounded-lg border border-slate-200 p-3"><legend className="px-1 font-semibold">{table.name}</legend><div className="grid gap-2 sm:grid-cols-2">{table.fields.map(field => {
        const key = `${table.id}.${field.id}`;
        return <label key={key} className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm hover:bg-slate-50"><input type="checkbox" checked={selectedFields.includes(key)} disabled={field.isSelectable === false} onChange={() => onToggleField(key)} />{field.label}</label>;
      })}</div></fieldset>)}</div>
    </details>}
    {tables.length > 1 && <details><summary className="cursor-pointer rounded-md py-2 font-medium text-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600">Criar ligação por seletores</summary>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="form-label">Tabela de origem<select className="form-input mt-1" value={sourceTable} onChange={e => { setSourceTable(e.target.value); setSourceField(''); }}><option value="">Selecione</option>{tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label className="form-label">Campo de origem<select className="form-input mt-1" value={sourceField} disabled={!source} onChange={e => setSourceField(e.target.value)}><option value="">Selecione</option>{source?.fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        <label className="form-label">Tabela de destino<select className="form-input mt-1" value={targetTable} onChange={e => { setTargetTable(e.target.value); setTargetField(''); }}><option value="">Selecione</option>{tables.filter(t => t.id !== sourceTable).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label className="form-label">Campo de destino<select className="form-input mt-1" value={targetField} disabled={!target} onChange={e => setTargetField(e.target.value)}><option value="">Selecione</option>{target?.fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      </div><button type="button" disabled={!canConnect} className="btn-secondary mt-3" onClick={() => onCreateRelation({ tableId: sourceTable, fieldId: sourceField }, { tableId: targetTable, fieldId: targetField })}>Adicionar ligação</button>
    </details>}
  </article>;
}
