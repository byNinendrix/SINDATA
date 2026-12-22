export function codigoDescricao(codigo: string | number | null | undefined, descricao: string | null | undefined): string {
  const codigoTexto = codigo == null ? '' : String(codigo).trim();
  const descricaoTexto = descricao?.trim() ?? '';
  if (!codigoTexto) return descricaoTexto || '—';
  return descricaoTexto ? `${codigoTexto} — ${descricaoTexto}` : codigoTexto;
}
