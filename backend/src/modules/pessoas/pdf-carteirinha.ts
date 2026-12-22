import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { z } from 'zod';
import { layoutCarteirinhaSchema } from '../configuracoes/layout-carteirinha.schema';

export type LayoutCarteirinha = z.infer<typeof layoutCarteirinhaSchema>;
type Campo = keyof LayoutCarteirinha;
export type DadosPdfCarteirinha = {
  nome: string; cpf: string; sangue: string; cidade: string; emissao: string; validade: string;
  frente: Buffer; verso: Buffer; foto: Buffer | null; qrConteudo: string; qrIlustrativo: boolean;
  layouts: { frente: LayoutCarteirinha; verso: LayoutCarteirinha };
};

const largura = 85.9 * 72 / 25.4;
const altura = 54.1 * 72 / 25.4;

function textoAjustado(page: PDFPage, font: PDFFont, texto: string, rect: LayoutCarteirinha[Campo]) {
  const x = largura * rect.x / 100, y = altura * (100 - rect.y - rect.altura) / 100;
  const w = largura * rect.largura / 100, h = altura * rect.altura / 100;
  let value = texto.replace(/[\r\n\t]+/g, ' ').trim();
  let size = Math.min(11, Math.max(4, h * 0.55));
  while (size > 4 && font.widthOfTextAtSize(value, size) > w - 2) size -= 0.5;
  while (value && font.widthOfTextAtSize(value, size) > w - 2) value = value.slice(0, -1);
  const textWidth = font.widthOfTextAtSize(value, size);
  const dx = rect.alinhamento === 'esquerda' ? 1 : rect.alinhamento === 'direita' ? w - textWidth - 1 : (w - textWidth) / 2;
  page.drawText(value, { x: x + Math.max(0, dx), y: y + Math.max(0, (h - size) / 2), size, font, color: rgb(0.07, 0.1, 0.15) });
}

async function png(bytes: Buffer): Promise<Buffer> {
  return sharp(bytes, { limitInputPixels: 20_000_000, failOn: 'error' }).rotate().png().toBuffer();
}

/** Gera os dois lados em memória; não acessa serviços nem grava arquivos. */
export async function gerarPdfCarteirinha(d: DadosPdfCarteirinha): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [frenteBytes, versoBytes, fotoBytes, qrBytes] = await Promise.all([
    png(d.frente), png(d.verso), d.foto ? png(d.foto) : Promise.resolve(null),
    QRCode.toBuffer(d.qrConteudo, { type: 'png', errorCorrectionLevel: 'M', margin: 1, width: 400 })
  ]);
  const backgrounds = { frente: await pdf.embedPng(frenteBytes), verso: await pdf.embedPng(versoBytes) };
  const foto = fotoBytes ? await pdf.embedPng(fotoBytes) : null;
  const qr = await pdf.embedPng(qrBytes);
  for (const lado of ['frente', 'verso'] as const) {
    const page = pdf.addPage([largura, altura]);
    page.drawImage(backgrounds[lado], { x: 0, y: 0, width: largura, height: altura });
    const layout = d.layouts[lado];
    for (const campo of Object.keys(layout) as Campo[]) {
      const rect = layout[campo];
      if (!rect.visivel) continue;
      const x = largura * rect.x / 100, y = altura * (100 - rect.y - rect.altura) / 100;
      const w = largura * rect.largura / 100, h = altura * rect.altura / 100;
      if (campo === 'foto') {
        if (foto) page.drawImage(foto, { x, y, width: w, height: h });
        else textoAjustado(page, font, 'Sem foto', rect);
      } else if (campo === 'qr') {
        const labelHeight = d.qrIlustrativo ? Math.min(9, h * 0.22) : 0;
        const side = Math.max(1, Math.min(w, h - labelHeight));
        page.drawImage(qr, { x: x + (w - side) / 2, y: y + labelHeight + (h - labelHeight - side) / 2, width: side, height: side });
        if (d.qrIlustrativo) {
          const label = 'QR ILUSTRATIVO';
          const size = Math.min(5, Math.max(3, (w - 2) / font.widthOfTextAtSize(label, 1)));
          page.drawText(label, { x: x + Math.max(0, (w - font.widthOfTextAtSize(label, size)) / 2), y, size, font, color: rgb(0, 0, 0) });
        }
      } else {
        textoAjustado(page, font, d[campo] || 'Não informado', rect);
      }
    }
  }
  return pdf.save();
}
