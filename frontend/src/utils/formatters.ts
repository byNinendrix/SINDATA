/** Presentation only: never discard malformed, partial, masked or legacy values. */
function completeDigits(value: string, lengths: number[]): string | null {
  if (!/^[\d.\-/()\s]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  return lengths.includes(digits.length) ? digits : null;
}

export function formatCpf(value: string): string {
  const digits = completeDigits(value, [11]);
  return digits ? digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : value;
}
export function formatCnpj(value: string): string {
  if (!/^[a-z\d.\-/\s]+$/i.test(value)) return value;
  const normalized = value.replace(/[.\-/\s]/g, '');
  return /^[a-z\d]{12}\d{2}$/i.test(normalized)
    ? normalized.replace(/^(.{2})(.{3})(.{3})(.{4})(\d{2})$/, '$1.$2.$3/$4-$5')
    : value;
}
export function formatCep(value: string): string {
  const digits = completeDigits(value, [8]);
  return digits ? digits.replace(/^(\d{5})(\d{3})$/, '$1-$2') : value;
}
export function formatTelefone(value: string): string {
  const digits = completeDigits(value, [10, 11]);
  if (!digits) return value;
  return digits.length === 11 ? digits.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3') : digits.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
}

/** Normalize only complete CPFs; free-text and partial search remain untouched. */
export function normalizeCpfSearch(value: string): string {
  return completeDigits(value, [11]) ?? value;
}
