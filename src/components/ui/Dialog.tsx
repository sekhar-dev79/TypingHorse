import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

/** A modal dialog that keeps focus inside and gives it back when it closes. */
export function Dialog({ title, description, wide = false, onClose, children }: { title: string; description?: ReactNode; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    (panel.current?.querySelector<HTMLElement>('[data-autofocus], input') ?? panel.current)?.focus();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  return <div className="dialog-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) close.current(); }}>
    <section ref={panel} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className={`dialog ${wide ? 'dialog-wide' : ''}`} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close.current(); }
      if (event.key !== 'Tab') return;
      event.stopPropagation();
      const fields = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea, a[href], [tabindex="0"]')];
      const first = fields[0], last = fields[fields.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
      <header className="dialog-heading"><div><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div><button type="button" className="icon-button" aria-label="Close" onClick={() => close.current()}><X size={22}/></button></header>
      <div className="dialog-body">{children}</div>
    </section>
  </div>;
}
