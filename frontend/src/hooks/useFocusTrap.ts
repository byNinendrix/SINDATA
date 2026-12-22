import { useEffect, useRef } from 'react';
import { tabWrapIndex } from '../utils/focus';

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** Keeps keyboard focus inside a temporary overlay and restores it on close. */
export function useFocusTrap<T extends HTMLElement>(active: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active || !ref.current) return;
    const container = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const elements = () => Array.from(container.querySelectorAll<HTMLElement>(focusableSelector))
      .filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));
    (elements()[0] ?? container).focus();

    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCloseRef.current(); return; }
      if (event.key !== 'Tab') return;
      const items = elements();
      if (!items.length) { event.preventDefault(); container.focus(); return; }
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = tabWrapIndex(items.length, current, event.shiftKey);
      if (next !== null) { event.preventDefault(); items[next].focus(); }
    };
    const focusin = (event: FocusEvent) => {
      if (event.target instanceof Node && !container.contains(event.target)) (elements()[0] ?? container).focus();
    };
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('focusin', focusin, true);
    return () => {
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('focusin', focusin, true);
      if (previous?.isConnected) previous.focus();
    };
  }, [active]);
  return ref;
}
