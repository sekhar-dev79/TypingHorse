export type LayoutId = 'qwerty' | 'dvorak' | 'colemak' | 'colemakdh' | 'workman' | 'azerty' | 'qwertz';

/** The four rows of a keyboard, left to right, without and with Shift. Each row starts at the same physical key. */
interface LayoutRows { label: string; plain: readonly [string, string, string, string]; shift: readonly [string, string, string, string] }
const capitals = (row: string) => row.toUpperCase();
const numbers = ['`1234567890-=', '~!@#$%^&*()_+'] as const;
const letters = (label: string, top: string, home: string, bottom: string, topShift = capitals(top), homeShift = capitals(home), bottomShift = capitals(bottom)): LayoutRows =>
  ({ label, plain: [numbers[0], top, home, bottom], shift: [numbers[1], topShift, homeShift, bottomShift] });

export const layouts: Record<LayoutId, LayoutRows> = {
  qwerty: letters('QWERTY', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'),
  dvorak: { label: 'Dvorak', plain: ['`1234567890[]', "',.pyfgcrl/=\\", 'aoeuidhtns-', ';qjkxbmwvz'], shift: ['~!@#$%^&*(){}', '"<>PYFGCRL?+|', 'AOEUIDHTNS_', ':QJKXBMWVZ'] },
  colemak: letters('Colemak', 'qwfpgjluy;[]\\', "arstdhneio'", 'zxcvbkm,./', 'QWFPGJLUY:{}|', 'ARSTDHNEIO"', 'ZXCVBKM<>?'),
  colemakdh: letters('Colemak-DH', 'qwfpbjluy;[]\\', "arstgmneio'", 'zxcdvkh,./', 'QWFPBJLUY:{}|', 'ARSTGMNEIO"', 'ZXCDVKH<>?'),
  workman: letters('Workman', 'qdrwbjfup;[]\\', "ashtgyneoi'", 'zxmcvkl,./', 'QDRWBJFUP:{}|', 'ASHTGYNEOI"', 'ZXMCVKL<>?'),
  azerty: { label: 'AZERTY', plain: ['²&é"\'(-è_çà)=', 'azertyuiop^$*', 'qsdfghjklmù', 'wxcvbn,;:!'], shift: ['²1234567890°+', 'AZERTYUIOP¨£µ', 'QSDFGHJKLM%', 'WXCVBN?./§'] },
  qwertz: { label: 'QWERTZ', plain: ['^1234567890ß´', 'qwertzuiopü+#', 'asdfghjklöä', 'yxcvbnm,.-'], shift: ['°!"§$%&/()=?`', "QWERTZUIOPÜ*'", 'ASDFGHJKLÖÄ', 'YXCVBNM;:_'] },
};
export const layoutIds = Object.keys(layouts) as LayoutId[];

const codes = [
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
] as const;
const places = new Map<string, readonly [number, number]>(codes.flatMap((row, line) => row.map((code, at) => [code, [line, at]] as const)));

/** What a physical key types in another layout. Keys that are not on the four rows are left alone. */
export function remapKey(code: string, shift: boolean, layout: LayoutId): string | null {
  const place = places.get(code);
  if (!place) return null;
  return (shift ? layouts[layout].shift : layouts[layout].plain)[place[0]]![place[1]] ?? null;
}
/** The same place on a QWERTY keyboard, which is how fingers are taught here. */
export function qwertyTwin(character: string, layout: LayoutId): string {
  if (layout === 'qwerty') return character;
  for (const kind of ['plain', 'shift'] as const) for (let row = 0; row < 4; row++) {
    const at = layouts[layout][kind][row]!.indexOf(character);
    if (at >= 0) return layouts.qwerty[kind][row]![at] ?? character;
  }
  return character;
}

const leftHand = new Set(['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyC', 'KeyV']);
/** 6 and B sit between the hands, so either Shift is fine for them. */
const either = new Set(['Digit6', 'KeyB', 'Space']);
/** True when Shift was held by the same hand that pressed the key. */
export const sameHandShift = (code: string, shift: 'ShiftLeft' | 'ShiftRight') => places.has(code) && !either.has(code) && leftHand.has(code) === (shift === 'ShiftLeft');
