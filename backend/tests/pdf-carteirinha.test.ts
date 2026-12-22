import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { gerarPdfCarteirinha, type LayoutCarteirinha } from '../src/modules/pessoas/pdf-carteirinha';
import { conteudoQr } from '../src/modules/pessoas/emissao-carteirinha';

function layout(): LayoutCarteirinha {
  const r = (x: number, y: number, visivel: boolean) => ({ x, y, largura: 30, altura: 15, visivel, alinhamento: 'centro' as const });
  return { foto: r(0, 0, true), nome: r(30, 0, true), sangue: r(60, 0, true), cpf: r(0, 20, true),
    cidade: r(30, 20, true), qr: r(60, 20, true), emissao: r(0, 40, true), validade: r(30, 40, true) };
}

test('gera PDF de dois lados com fundos e layouts e QR ilustrativo sem acessar rede', async () => {
  const fundo = await sharp({ create: { width: 30, height: 20, channels: 4, background: '#ffffff' } }).png().toBuffer();
  const pdf = await gerarPdfCarteirinha({ nome: 'Pessoa exemplo', cpf: 'CPF: 000.000.000-00', sangue: 'O+', cidade: 'Cidade',
    emissao: '01/01/2026', validade: '01/01/2028', frente: fundo, verso: fundo, foto: null,
    qrConteudo: 'SINDATA - QR ILUSTRATIVO - SEM VALIDACAO', qrIlustrativo: true,
    layouts: { frente: layout(), verso: layout() } });
  const documento = await PDFDocument.load(pdf);
  assert.equal(documento.getPageCount(), 2);
  for (const page of documento.getPages()) {
    assert.ok(Math.abs(page.getWidth() - 85.9 * 72 / 25.4) < 0.01);
    assert.ok(Math.abs(page.getHeight() - 54.1 * 72 / 25.4) < 0.01);
  }
});

test('QR usa chave e endereço informados; sem ambos retorna conteúdo ilustrativo', () => {
  const real = conteudoQr('00000000000', 'chave-de-exemplo', 'https://exemplo.invalid/sintese/');
  assert.equal(real.ilustrativo, false);
  const url = new URL(real.conteudo);
  assert.equal(url.hostname, 'exemplo.invalid');
  assert.equal(url.searchParams.get('filter'), 'PESSOAS_CHAVE_FICHA.CPF=00000000000;PESSOAS_CHAVE_FICHA.CHAVE=chave-de-exemplo');
  for (const [chave, endereco] of [[null, 'https://exemplo.invalid/'], ['chave', null], ['chave', 'invalido']] as const) {
    const qr = conteudoQr('00000000000', chave, endereco);
    assert.equal(qr.ilustrativo, true);
    assert.match(qr.conteudo, /ILUSTRATIVO/);
  }
});

test('recusa imagem inválida antes de produzir PDF', async () => {
  await assert.rejects(() => gerarPdfCarteirinha({ nome: 'Exemplo', cpf: '', sangue: '', cidade: '', emissao: '', validade: '',
    frente: Buffer.from('inválida'), verso: Buffer.from('inválida'), foto: null, qrConteudo: 'exemplo', qrIlustrativo: true,
    layouts: { frente: layout(), verso: layout() } }));
});
