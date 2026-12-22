import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { formatoReconhecido } from '../src/modules/configuracoes/imagemModelo';

test('aceita assinaturas de imagens raster para seleção local', () => {
  assert.ok(formatoReconhecido(Uint8Array.from([0xff, 0xd8, 0xff])));
  assert.ok(formatoReconhecido(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])));
  assert.ok(formatoReconhecido(new TextEncoder().encode('GIF89a')));
  assert.ok(formatoReconhecido(new TextEncoder().encode('RIFF0000WEBP')));
  assert.equal(formatoReconhecido(new TextEncoder().encode('<svg/>')), false);
  assert.equal(formatoReconhecido(Uint8Array.from([0xff, 0xd8])), false);
});
