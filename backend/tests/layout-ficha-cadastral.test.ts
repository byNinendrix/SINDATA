import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { dadosFichaCadastral, type PessoaFicha, type VinculoFicha, type DependenteFicha } from '../src/modules/pessoas/dados-ficha-cadastral';
import { gerarPdfFichaCadastral, type DadosFichaCadastral } from '../src/modules/pessoas/pdf-ficha-cadastral';

async function analisar(bytes: Uint8Array) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
  const paginas: Array<Array<{ str: string; x: number; y: number; largura: number; altura: number }>> = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pagina = await doc.getPage(i);
    const conteudo = await pagina.getTextContent();
    paginas.push(conteudo.items.filter(item => 'str' in item && item.str.trim()).map(item => {
      if (!('str' in item)) throw new Error('Item de texto esperado');
      return { str: item.str, x: item.transform[4], y: item.transform[5], largura: item.width, altura: item.height };
    }));
  }
  await doc.destroy();
  return paginas;
}

function validarGeometria(paginas: Awaited<ReturnType<typeof analisar>>) {
  for (const pagina of paginas) {
    for (const item of pagina) {
      assert.ok(item.x >= 27 && item.x + item.largura <= 815, `Texto fora da largura: ${item.str}`);
      assert.ok(item.y >= 27 && item.y + item.altura <= 595, `Texto fora da altura: ${item.str}`);
    }
    for (let i = 0; i < pagina.length; i++) for (let j = i + 1; j < pagina.length; j++) {
      const a = pagina[i], b = pagina[j];
      const overlapX = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y);
      assert.ok(overlapX < 0.5 || overlapY < 0.5, `Textos sobrepostos: ${a.str} / ${b.str}`);
    }
  }
}

test('ficha comum com vínculos e dependentes cabe em uma página sem sobreposição', async () => {
  const p = { cpf: '00000000000', nome: 'Pessoa Exemplo', nomeSocial: null, mae: 'Mãe Exemplo', pai: 'Pai Exemplo',
    endereco: 'Rua Exemplo', complemento: 'Sala 1', nascimento: '01/01/1980', email: 'teste@example.invalid' } as PessoaFicha;
  const vinculos = [{ situacao: 'Ativo', matricula: '123', empresa: 'Ente Exemplo', predio: 'Escola Exemplo', associado: -1 },
    { situacao: 'Inativo', matricula: '456', empresa: 'Município Exemplo', predio: 'Outra Escola', associado: 0 }] as VinculoFicha[];
  const dependentes = [{ nome: 'Dependente Exemplo', sexo: 'F', parentesco: 'Filho(a)', nascimento: '01/01/2010' }] as DependenteFicha[];
  const foto = await sharp({ create: { width: 20, height: 24, channels: 3, background: '#80aabb' } }).png().toBuffer();
  const ficha = dadosFichaCadastral(p, vinculos, dependentes, 'Sindicato Exemplo', null, foto);
  const bytes = await gerarPdfFichaCadastral(ficha);
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 1);
  const paginas = await analisar(bytes); validarGeometria(paginas);
  const texto = paginas.flat().map(item => item.str).join(' ');
  for (const valor of ['Mãe Exemplo', 'Sala 1', 'Escola Exemplo', 'Outra Escola', 'Dependente Exemplo']) assert.ok(texto.includes(valor), valor);
});

test('conteúdo longo e várias linhas continuam em outras páginas sem perda ou sobreposição', async () => {
  const tokens = Array.from({ length: 900 }, (_, i) => `T${String(i).padStart(4, '0')}`);
  const dados: DadosFichaCadastral = { entidade: 'Sindicato Exemplo', logo: null, foto: null,
    secoes: [{ titulo: 'Cadastro', campos: [{ titulo: 'Observação longa', valor: tokens.join(' ') }, { titulo: 'Outro campo', valor: 'Valor preservado' }] }],
    vinculos: Array.from({ length: 18 }, (_, i) => [{ titulo: 'Matrícula', valor: `MAT${i}` }, { titulo: 'Prédio', valor: `Escola ${i} - ${'Setor '.repeat(20)}` }]),
    dependentes: Array.from({ length: 12 }, (_, i) => [{ titulo: 'Nome', valor: `Dependente ${i}` }]) };
  const bytes = await gerarPdfFichaCadastral(dados);
  const paginas = await analisar(bytes); assert.ok(paginas.length > 1); validarGeometria(paginas);
  const texto = paginas.flat().map(item => item.str).join(' ');
  for (const token of tokens) assert.ok(texto.includes(token), `Ausente: ${token}`);
  for (let i = 0; i < 18; i++) assert.match(texto, new RegExp(`MAT${i}(?![0-9])`));
  for (let i = 0; i < 12; i++) assert.match(texto, new RegExp(`Dependente\\s+${i}(?![0-9])`));
  assert.match(texto, /Valor preservado/);
});

test('um vínculo com campo extenso continua em outras páginas sem perder conteúdo', async () => {
  const tokens = Array.from({ length: 700 }, (_, i) => `P${String(i).padStart(4, '0')}`);
  const dados: DadosFichaCadastral = {
    entidade: 'Sindicato Exemplo', logo: null, foto: null, secoes: [],
    vinculos: [[{ titulo: 'Matrícula', valor: 'MAT-LONGO' }, { titulo: 'Prédio', valor: tokens.join(' ') }]],
    dependentes: [],
  };
  const paginas = await analisar(await gerarPdfFichaCadastral(dados));
  assert.ok(paginas.length > 1);
  validarGeometria(paginas);
  const texto = paginas.flat().map(item => item.str).join(' ');
  assert.ok(texto.includes('MAT-LONGO'));
  for (const token of tokens) assert.ok(texto.includes(token), `Ausente: ${token}`);
  assert.match(texto, /cont\./);
});
