import { useMemo, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { buildOwnTheme, coloursOf, contrast, inkOn, ownColourNames, readOwnColours, type OwnColours, type Theme } from '../../themes/themes';
import { Horse } from '../brand/Horse';

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const encode = (colours: OwnColours) => ownColourNames.map(({ key }) => colours[key].slice(1)).join('-').toLowerCase();
const decode = (code: string) => { const parts = code.trim().split('-'); return readOwnColours(Object.fromEntries(ownColourNames.map(({ key }, index) => [key, `#${parts[index] ?? ''}`]))); };

/** Seven colours in, a whole theme out. It starts from whatever is on screen now. */
export default function ThemeMaker({ onClose }: { onClose: () => void }) {
  const { theme, ownColours, saveOwn } = useTheme();
  const [colours, setColours] = useState<OwnColours>(() => ownColours ?? coloursOf(theme)), [code, setCode] = useState(''), [note, setNote] = useState('');
  const made = useMemo(() => buildOwnTheme(colours), [colours]);
  const samePage = same(made.background, colours.page), changed = [!same(made.textPrimary, colours.ink) && 'text', !same(made.accent, colours.accent) && 'main colour', !same(made.incorrect, colours.wrong) && 'mistake colour'].filter(Boolean);
  function load() { const next = decode(code); if (next) { setColours(next); setNote('Colours loaded.'); setCode(''); } else setNote('That is not a TypingHorse colour code.'); }
  return <div className="theme-maker">
    <div className="maker-colours">{ownColourNames.map(({ key, label, note: hint }) => <label key={key}><input type="color" value={colours[key]} onChange={event => setColours(now => ({ ...now, [key]: event.target.value }))}/><span><strong>{label}</strong><small>{hint}</small></span></label>)}</div>
    <div className="maker-side">
      <MadePreview theme={made}/>
      <p className="quiet">{changed.length ? `The ${changed.join(' and the ')} will be a little ${made.group === 'dark' ? 'lighter' : 'darker'} than you picked, so it can be read.` : samePage ? 'Every colour can be read as it is.' : ''}{!samePage && ` The page will be ${made.group === 'dark' ? 'darker' : 'lighter'} than you picked, because the same text is used on the page and on the sheets.`}</p>
      <div className="button-row"><button type="button" className="primary-button" onClick={() => { saveOwn(colours); onClose(); }}>Use this theme</button><button type="button" className="secondary-button" onClick={onClose}>Back to the gallery</button></div>
      <details className="maker-share"><summary>Share or load colours</summary>
        <p className="quiet">Send this code to a friend, or paste one of theirs.</p>
        <code>{encode(colours)}</code>
        <div className="button-row"><button type="button" className="text-button" onClick={() => { void navigator.clipboard.writeText(encode(colours)).then(() => setNote('Code copied.'), () => setNote('Select the code above and copy it.')); }}>Copy my code</button><label className="maker-code"><span className="sr-only">A code from someone else</span><input type="text" value={code} maxLength={60} placeholder="Paste a code" onChange={event => setCode(event.target.value)}/></label><button type="button" className="text-button" disabled={!code.trim()} onClick={load}>Load it</button></div>
      </details>
      <p role="status" className="quiet">{note}</p>
    </div>
  </div>;
}

function MadePreview({ theme }: { theme: Theme }) {
  const typed = 'the quick ', wrong = 'b', rest = 'rown horse';
  return <div className="maker-preview" role="img" aria-label="Preview of your theme" style={{ background: theme.background, color: theme.textPrimary, borderLeftColor: theme.rail }} data-tight={contrast(theme.background, theme.cardBg) < 1.05 || undefined}>
    <div style={{ background: theme.cardBg, borderColor: theme.divider }}><p><span style={{ color: theme.correct }}>{typed}</span><span style={{ background: theme.incorrect, color: inkOn(theme.incorrect, theme) }}>{wrong}</span><b style={{ background: theme.silk, color: inkOn(theme.silk, theme) }}>{rest[0]}</b>{rest.slice(1)}</p><small style={{ color: theme.textMuted }}>42 WPM, 96% accurate</small></div>
    <span style={{ color: theme.accent }}><Horse gait="canter"/></span><i style={{ background: theme.accent, color: inkOn(theme.accent, theme) }}>Next run</i>
  </div>;
}
