import { ArrowLeft, RotateCcw } from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';
import { typingFont, useSettings, type Settings } from '../../core/settingsStore';
import type { CharState, WordState } from '../../core/TypingEngine';
import { playClickSound, playErrorSound } from '../../core/SoundEngine';
import { ThemeGallery } from '../theme/ThemeSwitcher';
import { Word } from '../typing/Word';
import { Segmented } from '../ui/Segmented';

export function SettingsPage({ onBack }: { onBack: () => void }) {
  const { settings, updateSettings: update, resetSettings } = useSettings();
  const backspace = settings.confidenceMode === 'max' ? 'off' : settings.freedomMode ? 'any' : settings.confidenceMode === 'on' ? 'word' : 'last';
  const backspaceRules: Record<string, Partial<Settings>> = { last: { confidenceMode: 'off', freedomMode: false }, any: { confidenceMode: 'off', freedomMode: true }, word: { confidenceMode: 'on', freedomMode: false }, off: { confidenceMode: 'max', freedomMode: false } };
  return <section className="settings-page" aria-labelledby="settings-title">
    <header className="page-heading"><div><h1 id="settings-title">Settings</h1><p>Changes apply at once and stay on this device.</p></div><div className="button-row"><button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={18}/> Back</button><button type="button" className="text-button" onClick={resetSettings}><RotateCcw size={17}/> Use the defaults</button></div></header>
    <Preview settings={settings}/>
    <div className="settings-sections">
      <Section title="Theme" wide><ThemeGallery/></Section>
      <Section title="Text">
        <Row label="Typeface"><Segmented label="Typeface" value={settings.fontFamily} onChange={fontFamily => update({ fontFamily })} options={[{ value: 'mono', label: 'Clear' }, { value: 'sans', label: 'Natural' }, { value: 'typewriter', label: 'Typewriter' }, { value: 'system', label: 'Code' }]}/></Row>
        <Slider label="Text size" value={settings.fontSize} min={1} max={3} step={.25} show={value => `${Math.round(value / 1.5 * 100)}%`} onChange={fontSize => update({ fontSize })}/>
        <Slider label="Space between lines" value={settings.lineHeight} min={1.4} max={2.4} step={.1} show={value => value.toFixed(1)} onChange={lineHeight => update({ lineHeight })}/>
        <Slider label="Lines on screen" value={settings.visibleLines} min={2} max={6} step={1} show={String} onChange={visibleLines => update({ visibleLines })}/>
        <Toggle label="Underline the current word" checked={settings.highlightWord} onChange={highlightWord => update({ highlightWord })}/>
        <Toggle label="Fade what is already typed" checked={settings.flipTestColors} onChange={flipTestColors => update({ flipTestColors })}/>
      </Section>
      <Section title="Cursor and screen">
        <Row label="Cursor"><Segmented label="Cursor" value={settings.caretStyle} onChange={caretStyle => update({ caretStyle })} options={[{ value: 'keycap', label: 'Keycap' }, { value: 'line', label: 'Line' }, { value: 'block', label: 'Block' }, { value: 'underline', label: 'Under' }, { value: 'outline', label: 'Box' }]}/></Row>
        <Row label="Cursor movement"><Segmented label="Cursor movement" value={settings.caretSmoothness} onChange={caretSmoothness => update({ caretSmoothness })} options={[{ value: 'off', label: 'Instant' }, { value: 'normal', label: 'Quick' }, { value: 'medium', label: 'Smooth' }, { value: 'high', label: 'Gliding' }]}/></Row>
        <Row label="Numbers while typing"><Segmented label="Numbers while typing" value={settings.liveStatsStyle} onChange={liveStatsStyle => update({ liveStatsStyle })} options={[{ value: 'text', label: 'Large' }, { value: 'mini', label: 'Small' }, { value: 'hidden', label: 'Only time' }]}/></Row>
        <Toggle label="Show the horse and track" checked={settings.showTrack} onChange={showTrack => update({ showTrack })}/>
        <Toggle label="Scroll lines smoothly" checked={settings.smoothLineScroll} onChange={smoothLineScroll => update({ smoothLineScroll })}/>
        <Toggle label="Remind me when typing is paused" note="Shows a message when you click away from the text." checked={settings.focusHint} onChange={focusHint => update({ focusHint })}/>
      </Section>
      <Section title="Mistakes and corrections">
        <Row label="Show a mistake as"><Segmented label="Show a mistake as" value={settings.indicateTypos} onChange={indicateTypos => update({ indicateTypos })} options={[{ value: 'off', label: 'Marked letter' }, { value: 'below', label: 'Yours below' }, { value: 'replace', label: 'Yours instead' }]}/></Row>
        <Row label="After a wrong key" note={{ off: 'Keep typing and fix it if you like.', letter: 'Wait at the letter until it is right.', word: 'Wait at the end of the word until it is right.' }[settings.stopOnError]}><Segmented label="After a wrong key" value={settings.stopOnError} onChange={stopOnError => update({ stopOnError })} options={[{ value: 'off', label: 'Keep going' }, { value: 'letter', label: 'Fix the letter' }, { value: 'word', label: 'Fix the word' }]}/></Row>
        <Row label="Backspace reaches" note={{ last: 'Into the word before, if it has a mistake.', any: 'Back through every word.', word: 'Only within the word you are typing.', off: 'What you type stays typed.' }[backspace]}><Segmented label="Backspace reaches" value={backspace} onChange={value => update(backspaceRules[value]!)} options={[{ value: 'last', label: 'Last mistake' }, { value: 'any', label: 'Any word' }, { value: 'word', label: 'This word' }, { value: 'off', label: 'Nothing' }]}/></Row>
        <Toggle label="Hide my mistakes until the end" checked={settings.blindMode} onChange={blindMode => update({ blindMode })}/>
      </Section>
      <Section title="Challenge">
        <Row label="End the run" note="A strict way to practise accuracy."><Segmented label="End the run" value={settings.difficulty} onChange={difficulty => update({ difficulty })} options={[{ value: 'normal', label: 'At the finish' }, { value: 'expert', label: 'At a wrong word' }, { value: 'master', label: 'At a wrong key' }]}/></Row>
        <Slider label="End if speed drops below" value={settings.minSpeed} min={0} max={200} step={5} show={value => value ? `${value} WPM` : 'Off'} onChange={minSpeed => update({ minSpeed })}/>
        <Slider label="End if accuracy drops below" value={settings.minAccuracy} min={0} max={100} step={5} show={value => value ? `${value}%` : 'Off'} onChange={minAccuracy => update({ minAccuracy })}/>
        <Toggle label="Finish on the last letter" note="Word runs end without a final Space, even with a mistake in the last word." checked={settings.quickEnd} onChange={quickEnd => update({ quickEnd })}/>
      </Section>
      <Section title="Sound">
        <Toggle label="Click with each key" checked={settings.soundOnClick} onChange={soundOnClick => { update({ soundOnClick }); if (soundOnClick) playClickSound(settings.soundVolume); }}/>
        <Toggle label="Low note on a mistake" checked={settings.soundOnError} onChange={soundOnError => { update({ soundOnError }); if (soundOnError) playErrorSound(settings.soundVolume); }}/>
        <Slider label="Volume" value={settings.soundVolume} min={0} max={1} step={.1} show={value => `${Math.round(value * 100)}%`} onChange={soundVolume => { update({ soundVolume }); playClickSound(soundVolume); }}/>
      </Section>
    </div>
  </section>;
}

const char = (value: string, status: CharState['status'], typed?: string): CharState => ({ char: value, status, typed });
/** A frozen moment of typing that shows every choice below. */
function Preview({ settings }: { settings: Settings }) {
  const words = useMemo<WordState[]>(() => {
    const sample = 'Settle in, breathe out, and let your fingers find the next word on their own.'.split(' ');
    return sample.map((word, index) => ({ completed: index < 4, chars: [...word].map((letter, position) => index < 3 || (index === 3 && position !== 1) || (index === 4 && position < 1) ? char(letter, 'correct', letter) : index === 3 ? char(letter, 'incorrect', 'm') : char(letter, 'pending')) }));
  }, []);
  return <div className="settings-preview run-sheet" role="img" aria-label="Preview of the typing text"><div className="typing-area" data-highlight={settings.highlightWord || undefined} data-fade={settings.flipTestColors || undefined} data-blind={settings.blindMode || undefined} style={{ fontSize: `${settings.fontSize}rem`, lineHeight: settings.lineHeight, fontFamily: typingFont(settings.fontFamily) }}>
    <div className="typing-content">{words.map((word, index) => <span className="word-slot" key={index}>{index === 4 ? <span className="word" data-current>{word.chars.map((letter, position) => <span className="char" data-status={letter.status} key={position}>{position === 1 && <i className="preview-caret" data-style={settings.caretStyle}/>}<b>{letter.char}</b></span>)}</span> : <Word word={word} wordIndex={index} current={false} indicateTypos={settings.indicateTypos}/>}<span className="gap"> </span></span>)}</div>
  </div></div>;
}

function Section({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <section className="sheet settings-section" data-wide={wide}><h2>{title}</h2>{children}</section>;
}
function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return <div className="settings-row"><div><p>{label}</p>{note && <small>{note}</small>}</div>{children}</div>;
}
function Toggle({ label, note, checked, onChange }: { label: string; note?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="settings-row settings-toggle"><span>{label}{note && <small>{note}</small>}</span><input type="checkbox" role="switch" className="switch" checked={checked} onChange={event => onChange(event.target.checked)}/></label>;
}
function Slider({ label, value, min, max, step, show, onChange }: { label: string; value: number; min: number; max: number; step: number; show: (value: number) => string; onChange: (value: number) => void }) {
  const id = useId();
  return <div className="settings-row settings-slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show(value)}</output><input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show(value)} onChange={event => onChange(Number(event.target.value))}/></div>;
}
