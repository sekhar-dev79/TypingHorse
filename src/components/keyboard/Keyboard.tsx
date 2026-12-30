import { useEffect, useState, type CSSProperties } from 'react';
import { layouts, qwertyTwin, remapKey, type LayoutId } from '../../core/layouts';
import { fingerFor, fingerIds, fingers, keyLabel, keyPosition } from '../../utils/fingerGuide';
import './keyboard.css';

interface Cap { id: string; label: string; units?: number; top?: string }
const shiftedTop: Record<string, string> = { '`': '~', '1': '!', '2': '@', '3': '#', '4': '$', '5': '%', '6': '^', '7': '&', '8': '*', '9': '(', '0': ')', '-': '_', '=': '+', '[': '{', ']': '}', '\\': '|', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?' };
const letters = (keys: string): Cap[] => [...keys].map(id => ({ id, label: id.toUpperCase(), top: shiftedTop[id] }));
/** What a key says in this layout. The key keeps its QWERTY name inside, because fingers go by place. */
function capFace(cap: Cap, layout: LayoutId): { label: string; top?: string } {
  if (layout === 'qwerty' || cap.id.length !== 1 || cap.id === ' ') return { label: cap.label, top: cap.top };
  for (let row = 0; row < 4; row++) {
    const at = layouts.qwerty.plain[row]!.indexOf(cap.id);
    if (at < 0) continue;
    const plain = layouts[layout].plain[row]![at] ?? '', shift = layouts[layout].shift[row]![at] ?? '';
    return plain.toUpperCase() === shift ? { label: shift } : { label: plain, top: shift };
  }
  return { label: cap.label, top: cap.top };
}
const rows: Cap[][] = [
  [...letters('`1234567890-='), { id: 'Backspace', label: 'Back', units: 2 }],
  [{ id: 'Tab', label: 'Tab', units: 1.5 }, ...letters('qwertyuiop[]'), { ...letters('\\')[0]!, units: 1.5 }],
  [{ id: 'CapsLock', label: 'Caps', units: 1.75 }, ...letters("asdfghjkl;'"), { id: 'Enter', label: 'Enter', units: 2.25 }],
  [{ id: 'ShiftLeft', label: 'Shift', units: 2.25 }, ...letters('zxcvbnm,./'), { id: 'ShiftRight', label: 'Shift', units: 2.75 }],
  [{ id: ' ', label: 'Space', units: 7 }],
];

export type KeyHeat = Map<string, { attempts: number; errors: number }>;
/** Four steps of one colour, from hardly any mistakes to one press in seven. */
export function heatLevel(row: { attempts: number; errors: number } | undefined, minimum = 1): number | null {
  if (!row || row.attempts < minimum) return null;
  const rate = row.errors / row.attempts;
  return rate <= .015 ? 0 : rate <= .04 ? 1 : rate <= .08 ? 2 : rate <= .14 ? 3 : 4;
}
/** Counts capitals and symbols on the key that carries them. */
export function heatFrom(stats: { key: string; attempts: number; errors: number }[], layout: LayoutId = 'qwerty'): KeyHeat {
  const heat: KeyHeat = new Map();
  for (const row of stats) {
    const key = keyPosition(qwertyTwin(row.key, layout)), prior = heat.get(key) ?? { attempts: 0, errors: 0 };
    heat.set(key, { attempts: prior.attempts + row.attempts, errors: prior.errors + row.errors });
  }
  return heat;
}

/**
 * One keyboard for the whole app. It can point at the next key, show which keys are learned,
 * colour keys by mistakes, or act as buttons.
 */
export function Keyboard({ label, next: wanted, layout = 'qwerty', learned, heat, minimum = 1, echo = false, press, onPick, picked }: { label: string; next?: string; layout?: LayoutId; learned?: string; heat?: KeyHeat; minimum?: number; echo?: boolean; /** A key to show as pressed, for a run being played back. */ press?: { key: string; wrong: boolean } | null; onPick?: (key: string) => void; picked?: string }) {
  const tapped = usePressedKey(echo), pressed = press ? press.key.length === 1 ? qwertyTwin(press.key, layout) : press.key : tapped, next = wanted && wanted.length === 1 ? qwertyTwin(wanted, layout) : wanted;
  const base = next ? keyPosition(next) : '', helpers = next ? fingerIds(next) : [];
  const needsShift = !!next && next.length === 1 && base !== next;
  const isNext = (id: string) => !!next && (id === base || id === next || (needsShift && ((id === 'ShiftLeft' && helpers.includes('left-little') && !fingerIds(base).includes('left-little')) || (id === 'ShiftRight' && helpers.includes('right-little') && !fingerIds(base).includes('right-little')))));
  return <div className="keyboard" role={onPick ? 'group' : 'img'} aria-label={label} data-heat={!!heat} data-learned={learned !== undefined}>
    {rows.map((row, index) => <div className="keyboard-row" key={index}>{row.map(cap => {
      const stats = heat?.get(cap.id), level = heat ? heatLevel(stats, minimum) : null;
      const title = heat && cap.id.length === 1 ? stats && stats.attempts >= minimum ? `${keyLabel(cap.id)}: ${stats.errors} ${stats.errors === 1 ? 'mistake' : 'mistakes'} in ${stats.attempts} presses` : `${keyLabel(cap.id)}: not enough typing yet` : undefined;
      const attributes = {
        className: 'board-key', style: { '--units': cap.units ?? 1 } as CSSProperties, title,
        'data-next': isNext(cap.id) || undefined, 'data-pressed': pressed !== '' && (pressed === cap.id || keyPosition(pressed) === cap.id) || undefined, 'data-wrong': press?.wrong && (pressed === cap.id || keyPosition(pressed) === cap.id) || undefined,
        'data-bump': cap.id === 'f' || cap.id === 'j' || undefined, 'data-level': level ?? undefined, 'data-known': learned !== undefined && cap.id.length === 1 ? learned.includes(cap.id) : undefined,
        'data-word': cap.label.length > 1 || undefined, 'data-picked': picked === cap.id || undefined,
      };
      const { label: name, top } = capFace(cap, layout), face = <>{top && <small>{top}</small>}<span>{name}</span></>;
      return onPick ? <button type="button" key={cap.id} {...attributes} aria-label={`${cap.label.length > 1 ? cap.label : keyLabel(cap.id)}, ${fingerFor(cap.id).toLowerCase()}`} aria-pressed={picked === cap.id} onClick={() => onPick(cap.id)}>{face}</button> : <span key={cap.id} {...attributes}>{face}</span>;
    })}</div>)}
  </div>;
}

/** Lights up the key that was just pressed in the typing area. */
function usePressedKey(enabled: boolean) {
  const [pressed, setPressed] = useState('');
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const down = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.closest?.('.app-header, [role="dialog"]')) return;
      // The place that was pressed, whatever the letter on it.
      setPressed(event.key === 'Shift' ? event.code : remapKey(event.code, false, 'qwerty') ?? event.key);
      clearTimeout(timer); timer = setTimeout(() => setPressed(''), 160);
    };
    window.addEventListener('keydown', down);
    return () => { window.removeEventListener('keydown', down); clearTimeout(timer); };
  }, [enabled]);
  return pressed;
}

// Finger shapes for a left hand seen from above: x, y, height.
const shapes: [number, number, number][] = [[25, 65, 57], [65, 33, 88], [105, 17, 103], [145, 38, 83], [190, 109, 45]];
/** Both hands from above, with the finger that should move picked out. */
export function Hands({ target, all = false }: { target: string; all?: boolean }) {
  const active = all ? fingers.map(finger => String(finger.id)) : fingerIds(target);
  return <div className="hands" role="img" aria-label={all ? 'All fingers resting on the home row' : `${keyLabel(target)}: ${fingerFor(target).toLowerCase()}`}>{(['Left', 'Right'] as const).map(hand => <svg key={hand} viewBox="0 0 240 172" aria-hidden="true">
    <path className="hand-palm" transform={hand === 'Right' ? 'translate(240 0) scale(-1 1)' : undefined} d="M25 107 L174 107 Q184 113 190 122 L204 137 Q207 149 190 158 L174 168 L57 168 Q26 156 25 130 Z"/>
    {fingers.filter(finger => finger.hand === hand).map((finger, index) => {
      const [x, y, height] = shapes[hand === 'Left' ? index : 4 - index]!, left = hand === 'Right' ? 240 - x - 29 : x;
      return <g key={finger.id} className="hand-finger" data-active={active.includes(finger.id)}><rect x={left} y={y} width="29" height={height} rx="13"/><text x={left + 14.5} y={y + 24} textAnchor="middle">{finger.home === ' ' ? '' : finger.home.toUpperCase()}</text></g>;
    })}
  </svg>)}</div>;
}

/** Hands and keyboard together, with one sentence saying what to do. */
export function KeyGuide({ next: wanted, echo = true, layout = 'qwerty' }: { next: string; echo?: boolean; layout?: LayoutId }) {
  const next = wanted.length === 1 ? qwertyTwin(wanted, layout) : wanted, base = keyPosition(next), needsShift = next.length === 1 && base !== next;
  const home = fingers.find(finger => finger.id === fingerIds(base)[0])?.home;
  return <div className="key-guide">
    <Hands target={next}/>
    <p className="key-guide-cue"><kbd className="key">{keyLabel(wanted)}</kbd> {fingerFor(next)}{needsShift ? ', with Shift held by the other hand' : home && home !== base && home !== ' ' ? `, reaching from ${home.toUpperCase()}` : ''}</p>
    <Keyboard label={`Keyboard. Next key: ${keyLabel(wanted)}`} next={wanted} layout={layout} echo={echo}/>
  </div>;
}
