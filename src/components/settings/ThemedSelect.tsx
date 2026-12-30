import { Check, ChevronDown } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';

// A shared open event makes exclusivity work across game controls and vocabulary.
const OPEN_EVENT = 'typinghorse-select-open';
export interface SelectOption { value: string; label: string; description?: ReactNode; /** Options with the same group stand together under its name. */ group?: string }
export function ThemedSelect({ label, value, options, onChange, disabled = false, hideLabel = false }: {
  label: string; value: string; options: readonly SelectOption[];
  onChange: (value: string) => void; disabled?: boolean; hideLabel?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const selected = Math.max(0, options.findIndex(option => option.value === value));
  const [active, setActive] = useState(selected), [fromRight, setFromRight] = useState(false);
  function show() {
    if (disabled) return;
    document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
    // The list opens towards the side that has room for it.
    const box = root.current?.getBoundingClientRect();
    setFromRight(!!box && box.left + Math.max(box.width, 360) > document.documentElement.clientWidth - 12);
    setActive(selected); setOpen(true);
  }
  function close(returnFocus = false) { setOpen(false); if (returnFocus) trigger.current?.focus(); }
  function choose(index: number) { const option = options[index]; if (!option) return; onChange(option.value); close(true); }
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const another = (event: Event) => { if ((event as CustomEvent).detail !== id) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener(OPEN_EVENT, another);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener(OPEN_EVENT, another); };
  }, [id]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useEffect(() => { if (open) root.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus(); }, [open]);
  useEffect(() => { if (open) root.current?.querySelector(`[data-option-index="${active}"]`)?.scrollIntoView({block:'nearest'}); }, [active,open]);
  return <div ref={root} className="select-control" data-dropdown-open={open} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <button ref={trigger} type="button" className="select-trigger" aria-label={hideLabel ? `${label}: ${options[selected]?.label}` : undefined} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} disabled={disabled} onClick={() => open ? close() : show()} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {event.preventDefault(); show();} }}>
      {!hideLabel && <><span className="select-label">{label}</span> </>}<span className="select-value">{options[selected]?.label}</span><ChevronDown size={18} aria-hidden="true"/>
    </button>
    {open && <div id={id} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`${id}-${active}`} className="select-menu" data-from={fromRight ? 'right' : 'left'} onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setActive(index => (index + (event.key === 'ArrowDown' ? 1 : options.length-1)) % options.length); }
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); setActive(event.key === 'Home' ? 0 : options.length-1); }
      if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); choose(active);}
      if (event.key === 'Tab') close();
    }}>{options.map((option,index) => <Fragment key={option.value}>{option.group && option.group !== options[index - 1]?.group && <p className="select-group" role="presentation">{option.group}</p>}<div id={`${id}-${index}`} role="option" aria-selected={value === option.value} data-option-index={index} data-active={active === index} onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}><span><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>{value === option.value && <Check size={15} aria-hidden="true"/>}</div></Fragment>)}</div>}
  </div>;
}
