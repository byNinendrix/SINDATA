import { layoutInicial, type ConfiguracaoModelo, type LadoCarteira, type LayoutCarteira, type ModeloEditavel } from '../configuracoes/layoutCarteirinha';

/** Nas prévias ilustrativas, usa o padrão do configurador se não houver layout salvo. */
export function layoutsParaImpressao(modelo: ModeloEditavel, configuracao: ConfiguracaoModelo, ilustrativa = false): Partial<Record<LadoCarteira, LayoutCarteira>> {
  return {
    frente: configuracao.frente.layout ?? (ilustrativa ? layoutInicial(modelo, 'frente') : undefined),
    verso: configuracao.verso.layout ?? (ilustrativa ? layoutInicial(modelo, 'verso') : undefined)
  };
}
