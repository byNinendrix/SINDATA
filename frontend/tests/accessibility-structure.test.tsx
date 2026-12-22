import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AccessibleReportBuilder } from '../src/modules/relatorios/components/AccessibleReportBuilder';
import { SaveReportModal } from '../src/modules/relatorios/components/SaveReportModal';
import type { ReportTableMetadata } from '../src/modules/relatorios/types/reportBuilder.types';

const tables: ReportTableMetadata[] = [
  { id: 'a', name: 'Tabela A', description: '', fields: [{ id: 'x', label: 'Campo X' }, { id: 'z', label: 'Indisponível', isSelectable: false }] },
  { id: 'b', name: 'Tabela B', description: '', fields: [{ id: 'y', label: 'Campo Y' }] }
];

test('alternativa ao canvas oferece campos e seletores sem habilitar campos indisponíveis', () => {
  const html = renderToStaticMarkup(<AccessibleReportBuilder tables={tables} selectedFields={['a.x']} onToggleField={() => {}} onCreateRelation={() => {}} />);
  assert.match(html, /Escolher campos do relatório/);
  assert.match(html, /Criar ligação por seletores/);
  assert.match(html, /Tabela de origem/);
  assert.match(html, /Campo de destino/);
  assert.match(html, /type="checkbox" checked=""/);
  assert.match(html, /type="checkbox" disabled=""/);
});

test('modal de relatório expõe nome e semântica de diálogo', () => {
  const html = renderToStaticMarkup(<SaveReportModal open onClose={() => {}} onSave={() => {}} />);
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-labelledby="save-report-title"/);
  assert.match(html, /id="save-report-title"/);
});
