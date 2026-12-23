import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { readFile } from 'fs/promises';
import sharp from 'sharp';

export type CampoFicha = { titulo: string; valor: string };
export type DadosFichaCadastral = {
  entidade: string;
  logo: Buffer | null;
  foto: Buffer | null;
  mascarada?: boolean;
  secoes: Array<{ titulo: string; campos: CampoFicha[] }>;
  vinculos: CampoFicha[][];
  dependentes: CampoFicha[][];
};
export class CaractereNaoSuportadoFicha extends Error {
  constructor() { super('A ficha contém caracteres não suportados pelas fontes instaladas.'); }
}

const pageWidth = 842, pageHeight = 595, margin = 28, gutter = 12;
const ink = rgb(0.09, 0.14, 0.2), muted = rgb(0.32, 0.37, 0.42), accent = rgb(0.05, 0.35, 0.42);

/** Monta o arquivo em memória a partir de valores já autorizados e preparados. */
export async function gerarPdfFichaCadastral(dados: DadosFichaCadastral): Promise<Uint8Array> {
  const documento = await PDFDocument.create();
  documento.registerFontkit(fontkit);
  const carregar = async (caminho: string) => documento.embedFont(await readFile(require.resolve(caminho)), { subset: true });
  const [normal, normalExt, negrito, negritoExt, arabe, universal, emoji] = await Promise.all([
    carregar('@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff'),
    carregar('@fontsource/noto-sans/files/noto-sans-latin-ext-400-normal.woff'),
    carregar('@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff'),
    carregar('@fontsource/noto-sans/files/noto-sans-latin-ext-700-normal.woff'),
    carregar('@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff'),
    carregar('@fontsource/unifont/files/unifont-latin-400-normal.woff'),
    carregar('@fontsource/noto-emoji/files/noto-emoji-emoji-400-normal.woff')
  ]);
  const caracteres = new Map<PDFFont, Set<number>>([normal, normalExt, negrito, negritoExt, arabe, universal, emoji].map(fonte => [fonte, new Set(fonte.getCharacterSet())]));
  const fontes = { normal: [normal, normalExt, arabe, universal, emoji], negrito: [negrito, negritoExt, arabe, universal, emoji] };
  async function imagem(entrada: Buffer | null) {
    if (!entrada?.length) return null;
    const bytes = await sharp(entrada, { limitInputPixels: 20_000_000, failOn: 'error' }).rotate().png().toBuffer();
    return documento.embedPng(bytes);
  }
  const [logo, foto] = await Promise.all([imagem(dados.logo), imagem(dados.foto)]);
  let pagina: PDFPage;
  let y = 0;

  function texto(textoOriginal: string): string {
    return (textoOriginal || 'Não informado').replace(/[\r\n\t]+/g, ' ').trim() || 'Não informado';
  }
  type Peso = keyof typeof fontes;
  function trechos(valor: string, peso: Peso): Array<{ fonte: PDFFont; texto: string }> {
    const partes: Array<{ fonte: PDFFont; texto: string }> = [];
    for (const letra of valor) {
      const fonte = fontes[peso].find(item => caracteres.get(item)!.has(letra.codePointAt(0)!));
      if (!fonte) throw new CaractereNaoSuportadoFicha();
      const anterior = partes[partes.length - 1];
      if (anterior?.fonte === fonte) anterior.texto += letra;
      else partes.push({ fonte, texto: letra });
    }
    return partes;
  }
  function largura(valor: string, peso: Peso, tamanho: number) {
    return trechos(valor, peso).reduce((total, parte) => total + parte.fonte.widthOfTextAtSize(parte.texto, tamanho), 0);
  }
  function desenhar(valor: string, peso: Peso, x: number, posicaoY: number, tamanho: number, cor: typeof ink) {
    for (const parte of trechos(texto(valor), peso)) {
      pagina.drawText(parte.texto, { x, y: posicaoY, size: tamanho, font: parte.fonte, color: cor });
      x += parte.fonte.widthOfTextAtSize(parte.texto, tamanho);
    }
  }
  function linhas(valor: string, size: number, larguraMax: number, peso: Peso = 'normal'): string[] {
    const palavras = texto(valor).split(/\s+/);
    const resultado: string[] = [];
    let linha = '';
    for (const palavra of palavras) {
      let restante = palavra;
      while (restante && largura(restante, peso, size) > larguraMax) {
        if (linha) { resultado.push(linha); linha = ''; }
        let fim = 1;
        const simbolos = Array.from(restante);
        while (fim < simbolos.length && largura(simbolos.slice(0, fim + 1).join(''), peso, size) <= larguraMax) fim++;
        resultado.push(simbolos.slice(0, fim).join('')); restante = simbolos.slice(fim).join('');
      }
      if (!restante) continue;
      const candidata = linha ? `${linha} ${restante}` : restante;
      if (linha && largura(candidata, peso, size) > larguraMax) { resultado.push(linha); linha = restante; }
      else linha = candidata;
    }
    if (linha) resultado.push(linha);
    return resultado.length ? resultado : ['Não informado'];
  }
  const passoLinha = 12;
  function novaPagina() {
    pagina = documento.addPage([pageWidth, pageHeight]);
    if (logo) {
      const escala = Math.min(70 / logo.width, 32 / logo.height);
      pagina.drawImage(logo, { x: margin, y: pageHeight - 50, width: logo.width * escala, height: logo.height * escala });
    }
    desenhar('FICHA CADASTRAL', 'negrito', margin + (logo ? 80 : 0), pageHeight - 34, 12, accent);
    if (dados.mascarada) desenhar('DADOS MASCARADOS', 'negrito', pageWidth - margin - 110, pageHeight - 34, 8, muted);
    pagina.drawLine({ start: { x: margin, y: pageHeight - 57 }, end: { x: pageWidth - margin, y: pageHeight - 57 }, thickness: 1, color: accent });
    y = pageHeight - 72;
    const nomeEntidade = linhas(dados.entidade, 9, pageWidth - 2 * margin, 'negrito');
    // A coluna de razão social no SGS tem limite físico de 100 caracteres.
    if (nomeEntidade.length > 30) throw new Error('Nome da entidade excede a área disponível do cabeçalho.');
    for (const linha of nomeEntidade) { desenhar(linha, 'negrito', margin, y, 9, ink); y -= passoLinha; }
    y -= 6;
  }
  function tituloSecao(titulo: string) {
    if (y < margin + 48) novaPagina();
    desenhar(titulo, 'negrito', margin, y, 10, accent);
    pagina.drawLine({ start: { x: margin, y: y - 5 }, end: { x: pageWidth - margin, y: y - 5 }, thickness: 0.5, color: rgb(0.8, 0.85, 0.87) });
    y -= 19;
  }
  type LinhaTexto = { texto: string; peso: Peso; tamanho: number; cor: typeof ink };
  function desenharLinha(colunas: LinhaTexto[][], larguraColuna: number, espacamento: number, continuar: () => void, identificacaoContinuacao?: string) {
    const total = Math.max(...colunas.map(c => c.length));
    let indice = 0;
    while (indice < total) {
      if (y < margin + passoLinha) { novaPagina(); continuar(); }
      const capacidade = Math.max(1, Math.floor((y - margin) / passoLinha) + 1);
      const quantidade = Math.min(capacidade, total - indice);
      if (indice > 0 && identificacaoContinuacao) desenhar(identificacaoContinuacao, 'normal', margin, y, 9, muted);
      colunas.forEach((coluna, i) => coluna.slice(indice, indice + quantidade).forEach((parte, j) => {
        desenhar(parte.texto, parte.peso, margin + i * (larguraColuna + espacamento), y - j * passoLinha, parte.tamanho, parte.cor);
      }));
      y -= quantidade * passoLinha + 4;
      indice += quantidade;
      if (indice < total) { novaPagina(); continuar(); }
    }
  }
  function secao(titulo: string, campos: CampoFicha[], comFoto = false) {
    const larguraUtil = pageWidth - margin * 2 - (comFoto && foto ? 90 : 0);
    const larguraColuna = (larguraUtil - gutter * 3) / 4;
    let paginaFoto: PDFPage | null = null, fimFoto = 0;
    tituloSecao(titulo);
    if (comFoto && foto) {
      const escala = Math.min(74 / foto.width, 74 / foto.height);
      fimFoto = y - foto.height * escala + 8; paginaFoto = pagina;
      pagina.drawImage(foto, { x: pageWidth - margin - 74, y: fimFoto, width: foto.width * escala, height: foto.height * escala });
    }
    for (let i = 0; i < campos.length; i += 4) {
      const colunas = campos.slice(i, i + 4).map(campo => [
        ...linhas(campo.titulo, 8, larguraColuna, 'negrito').map(t => ({ texto: t, peso: 'negrito' as const, tamanho: 8, cor: muted })),
        ...linhas(campo.valor, 9.5, larguraColuna).map(t => ({ texto: t, peso: 'normal' as const, tamanho: 9.5, cor: ink }))
      ]);
      desenharLinha(colunas, larguraColuna, gutter, () => tituloSecao(`${titulo} (continuação)`));
    }
    if (paginaFoto === pagina) y = Math.min(y, fimFoto - 8);
    y -= 5;
  }
  function tabela(titulo: string, registros: CampoFicha[][], vazio: string) {
    tituloSecao(titulo);
    if (!registros.length) {
      desenhar(vazio, 'normal', margin, y, 9, muted); y -= 19; return;
    }
    const titulos = Array.from(new Set(registros.flatMap(registro => registro.map(campo => campo.titulo))));
    const quantidadeColunas = titulos.length + 1;
    const larguraColuna = (pageWidth - margin * 2 - (quantidadeColunas - 1) * gutter) / quantidadeColunas;
    if (larguraColuna < 20) throw new Error('A ficha tem colunas demais para apresentação legível.');
    const cabecalho = () => {
      const campos = ['Nº', ...titulos].map(t => linhas(t, 7.8, larguraColuna, 'negrito').map(linha => ({ texto: linha, peso: 'negrito' as const, tamanho: 7.8, cor: muted })));
      desenharLinha(campos, larguraColuna, gutter, () => tituloSecao(`${titulo} (continuação)`));
    };
    cabecalho();
    registros.forEach((registro, numero) => {
      const valores = [String(numero + 1), ...titulos.map(t => registro.find(campo => campo.titulo === t)?.valor || 'Não informado')];
      const colunas = valores.map(valor => linhas(valor, 9, larguraColuna).map(linha => ({ texto: linha, peso: 'normal' as const, tamanho: 9, cor: ink })));
      desenharLinha(colunas, larguraColuna, gutter, () => { tituloSecao(`${titulo} (continuação)`); cabecalho(); }, `${numero + 1} (cont.)`);
    });
    y -= 5;
  }
  novaPagina();
  dados.secoes.forEach((item, i) => secao(item.titulo, item.campos, i === 0));
  tabela('Filiações', dados.vinculos, 'Nenhum vínculo encontrado');
  tabela('Dependentes', dados.dependentes, 'Nenhum dependente encontrado');
  return documento.save();
}
