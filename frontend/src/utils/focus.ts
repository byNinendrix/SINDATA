/** Index to focus only when Tab must wrap or recover focus inside an overlay. */
export function tabWrapIndex(count: number, current: number, shift: boolean): number | null {
  if (count <= 0) return null;
  if (shift && current <= 0) return count - 1;
  if (!shift && (current < 0 || current >= count - 1)) return 0;
  return null;
}
