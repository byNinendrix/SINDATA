/** Only serve recognized raster formats as images; do not expose stored HTML or SVG. */
export function photoContentType(photo: Buffer): string | null {
  if (photo.length >= 3 && photo[0] === 0xff && photo[1] === 0xd8 && photo[2] === 0xff) return 'image/jpeg';
  if (photo.length >= 8 && photo.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (photo.length >= 6 && (photo.subarray(0, 6).toString('ascii') === 'GIF87a' || photo.subarray(0, 6).toString('ascii') === 'GIF89a')) return 'image/gif';
  if (photo.length >= 12 && photo.subarray(0, 4).toString('ascii') === 'RIFF' && photo.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}
