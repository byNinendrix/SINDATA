/** Opções declaradas no componente Modelo do cadastro de professores do SGS. */
export function modeloCarteiraPessoa(value: number | null | undefined): 'professor' | 'direcao' | null {
  if (value === 0) return 'professor';
  if (value === 1) return 'direcao';
  return null;
}

export function descricaoModeloCarteira(value: number | null | undefined): string {
  if (value === 0) return 'Professor(a)';
  if (value === 1) return 'Direção/Coordenação';
  if (value == null) return 'Não informado';
  return `Código não identificado: ${value}`;
}
