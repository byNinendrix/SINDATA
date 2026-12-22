import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { photoContentType } from '../src/modules/pessoas/photo-type';

test('identifica apenas formatos de imagem suportados', () => {
  assert.equal(photoContentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(photoContentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'image/png');
  assert.equal(photoContentType(Buffer.from('GIF89a')), 'image/gif');
  assert.equal(photoContentType(Buffer.from('RIFF0000WEBP')), 'image/webp');
  assert.equal(photoContentType(Buffer.from('<svg></svg>')), null);
  assert.equal(photoContentType(Buffer.alloc(0)), null);
});
