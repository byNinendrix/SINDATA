import { useState } from 'react';
import { layoutInicial, limitarRetangulo, type CampoCarteira, type ConfiguracaoModelo, type LadoCarteira, type LayoutCarteira, type ModeloEditavel, type Retangulo } from './layoutCarteirinha';

type Layouts = Record<ModeloEditavel, Record<LadoCarteira, LayoutCarteira>>;

function inicializar(): Layouts {
  return {
    professor: { frente: layoutInicial('professor', 'frente'), verso: layoutInicial('professor', 'verso') },
    funcionario: { frente: layoutInicial('funcionario', 'frente'), verso: layoutInicial('funcionario', 'verso') },
    direcao: { frente: layoutInicial('direcao', 'frente'), verso: layoutInicial('direcao', 'verso') }
  };
}

/** Alterações permanecem locais até o usuário salvar o lado em edição. */
export function useLayoutsCarteirinha(modelo: ModeloEditavel, salvos?: ConfiguracaoModelo) {
  const [layouts, setLayouts] = useState<Layouts>(() => {
    const iniciais = inicializar();
    for (const lado of ['frente', 'verso'] as const) {
      if (salvos?.[lado].layout) iniciais[modelo][lado] = salvos[lado].layout!;
    }
    return iniciais;
  });

  function atualizar(modelo: ModeloEditavel, lado: LadoCarteira, campo: CampoCarteira, alteracao: Partial<Retangulo>) {
    setLayouts((atual) => ({
      ...atual,
      [modelo]: {
        ...atual[modelo],
        [lado]: { ...atual[modelo][lado], [campo]: limitarRetangulo({ ...atual[modelo][lado][campo], ...alteracao }) }
      }
    }));
  }

  function restaurar(modelo: ModeloEditavel, lado: LadoCarteira) {
    setLayouts((atual) => ({ ...atual, [modelo]: { ...atual[modelo], [lado]: layoutInicial(modelo, lado) } }));
  }

  return { layouts, atualizar, restaurar };
}
