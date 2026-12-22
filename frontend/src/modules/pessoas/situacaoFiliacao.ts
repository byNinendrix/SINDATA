/** Usa os códigos da consulta de vínculos e prioriza um vínculo ativo, como o painel. */
export function situacaoFiliacao(items: ReadonlyArray<{ associado: number | null }>): 'filiado' | 'desfiliado' | 'indeterminada' {
  if (items.some((item) => item.associado === -1)) return 'filiado';
  if (items.length > 0 && items.every((item) => item.associado === 0)) return 'desfiliado';
  return 'indeterminada';
}
