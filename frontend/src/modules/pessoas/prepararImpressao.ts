/** Não inicia a impressão se a configuração atual não puder ser carregada. */
export async function prepararImpressao<T>(carregar: () => Promise<T>, aplicar: (configuracao: T) => void, imprimir: () => void): Promise<void> {
  const configuracao = await carregar();
  aplicar(configuracao);
  imprimir();
}
