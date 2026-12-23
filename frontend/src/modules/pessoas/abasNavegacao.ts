export function proximaAbaPessoa(indice: number, total: number, tecla: string): number | null {
  if (tecla === 'ArrowRight') return (indice + 1) % total;
  if (tecla === 'ArrowLeft') return (indice + total - 1) % total;
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return total - 1;
  return null;
}
