import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { gerarPdfFichaCadastral } from '../src/modules/pessoas/pdf-ficha-cadastral';

test('gera ficha em memória com imagem e múltiplas páginas para vários vínculos', async () => {
  const foto = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#ffffff' } }).png().toBuffer();
  const bytes = await gerarPdfFichaCadastral({ entidade: 'Sindicato Exemplo', logo: null, foto,
    secoes: [{ titulo: 'Dados pessoais', campos: [{ titulo: 'Mãe', valor: 'Maria Exemplo' }, { titulo: 'Complemento', valor: 'Sala 3' }] }],
    vinculos: Array.from({ length: 30 }, (_, i) => [{ titulo: 'Matrícula', valor: `${i}` }, { titulo: 'Prédio', valor: 'Escola Exemplo' }]),
    dependentes: [] });
  const pdf = await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() > 1);
  assert.equal(pdf.getPage(0).getWidth(), 842);
  assert.equal(pdf.getPage(0).getHeight(), 595);
});

test('gera ficha com textos Unicode de diferentes alfabetos', async () => {
  const bytes = await gerarPdfFichaCadastral({ entidade: 'Sindicato Exemplo', logo: null, foto: null,
    secoes: [{ titulo: 'Nome', campos: [{ titulo: 'Nome', valor: 'José 漢 Ж Ω سارة 🙂' }] }], vinculos: [], dependentes: [] });
  assert.ok((await PDFDocument.load(bytes)).getPageCount() >= 1);
});

test('rejeita símbolo indisponível nas fontes em vez de alterá-lo silenciosamente', async () => {
  await assert.rejects(() => gerarPdfFichaCadastral({ entidade: 'Sindicato Exemplo', logo: null, foto: null,
    secoes: [{ titulo: 'Nome', campos: [{ titulo: 'Nome', valor: `Pessoa ${String.fromCodePoint(0x10ffff)}` }] }], vinculos: [], dependentes: [] }), /caracteres não suportados/);
});
