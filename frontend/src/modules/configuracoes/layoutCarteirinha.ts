export type ModeloEditavel = 'professor' | 'funcionario' | 'direcao';
export type LadoCarteira = 'frente' | 'verso';
export type CampoCarteira = 'foto' | 'nome' | 'sangue' | 'cpf' | 'cidade' | 'qr' | 'emissao' | 'validade';
export type AlinhamentoTexto = 'esquerda' | 'centro' | 'direita';
export type Retangulo = { x: number; y: number; largura: number; altura: number; visivel: boolean; alinhamento?: AlinhamentoTexto };
export type LayoutCarteira = Record<CampoCarteira, Retangulo>;
export type ConfiguracaoLado = { layout: LayoutCarteira | null; revisao: number };
export type ConfiguracaoModelo = Record<LadoCarteira, ConfiguracaoLado>;

export const campos: Array<{ id: CampoCarteira; nome: string }> = [
  { id: 'foto', nome: 'Foto' }, { id: 'nome', nome: 'Nome' }, { id: 'sangue', nome: 'Tipo sanguíneo' },
  { id: 'cpf', nome: 'CPF' }, { id: 'cidade', nome: 'Cidade' }, { id: 'qr', nome: 'QR Code' },
  { id: 'emissao', nome: 'Data de emissão' }, { id: 'validade', nome: 'Validade' }
];

export function campoEhTexto(campo: CampoCarteira): boolean { return campo !== 'foto' && campo !== 'qr'; }

/** O centro preserva o comportamento dos layouts salvos antes dessa opção. */
export function estiloAlinhamento(alinhamento: AlinhamentoTexto | undefined) {
  if (alinhamento === 'esquerda') return { textAlign: 'left' as const, justifyContent: 'flex-start' as const };
  if (alinhamento === 'direita') return { textAlign: 'right' as const, justifyContent: 'flex-end' as const };
  return { textAlign: 'center' as const, justifyContent: 'center' as const };
}

/** Percentual do lado da carteirinha, limitado para não sair do quadro. */
export function limitarRetangulo(ret: Retangulo): Retangulo {
  const limitar = (valor: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, Number.isFinite(valor) ? valor : min)) * 10) / 10;
  const largura = limitar(ret.largura, 1, 100);
  const altura = limitar(ret.altura, 1, 100);
  return { ...ret, largura, altura, x: limitar(ret.x, 0, 100 - largura), y: limitar(ret.y, 0, 100 - altura) };
}

/** Calcula o arraste em porcentagens para manter o ajuste em qualquer tela. */
export function moverRetangulo(ret: Retangulo, dx: number, dy: number, larguraQuadro: number, alturaQuadro: number): Retangulo {
  if (!(larguraQuadro > 0) || !(alturaQuadro > 0)) return limitarRetangulo(ret);
  return limitarRetangulo({ ...ret, x: ret.x + (dx / larguraQuadro) * 100, y: ret.y + (dy / alturaQuadro) * 100 });
}

/** Valores iniciais de trabalho, não são uma afirmação de equivalência ao SGS. */
export function layoutInicial(modelo: ModeloEditavel, lado: LadoCarteira): LayoutCarteira {
  const frente = lado === 'frente';
  return {
    foto: { x: modelo === 'direcao' ? 19 : 12, y: 2, largura: 26, altura: 55, visivel: frente },
    nome: { x: 12, y: 62, largura: 84, altura: 12, visivel: frente, alinhamento: 'centro' },
    sangue: { x: 76, y: 80, largura: 18, altura: 10, visivel: frente, alinhamento: 'centro' },
    cpf: { x: 12, y: 80, largura: 60, altura: 10, visivel: frente, alinhamento: 'centro' },
    cidade: { x: 7, y: 3, largura: 86, altura: 10, visivel: !frente, alinhamento: 'centro' },
    qr: { x: 40, y: 64, largura: 20, altura: 30, visivel: !frente },
    emissao: { x: 7, y: 40, largura: 40, altura: 12, visivel: !frente, alinhamento: 'centro' },
    validade: { x: 52, y: 40, largura: 41, altura: 12, visivel: !frente, alinhamento: 'centro' }
  };
}
