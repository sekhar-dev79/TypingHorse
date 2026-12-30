import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { playGame, type GameSound } from '../../../core/SoundEngine';
import { typingFont, useSettings } from '../../../core/settingsStore';
import { useTheme } from '../../../hooks/useTheme';
import { canDraw3D, Stage, type World, type WorldLook } from './stage';
import './three.css';

/** Sounds of the 3D games, as loud as the person wants them. */
export function useGameSound() {
  const { settings } = useSettings(), latest = useRef(settings); latest.current = settings;
  return useCallback((sound: GameSound, pitch = 1, level = 1) => { const { gameSounds, soundVolume } = latest.current; if (gameSounds) playGame(sound, soundVolume * level, pitch); }, []);
}

/**
 * The picture of a 3D game. `running` lets time pass, `onFrame` is where the game moves on before each
 * frame is drawn, and what is inside is laid over the scene.
 */
export function Stage3D<W extends World>({ make, world, running, onFrame, children, className = '', expand = true }: { make: (look: WorldLook) => W; world: MutableRefObject<W | null>; running: boolean; onFrame?: (dt: number) => void; children?: ReactNode; className?: string; /** Offers the whole screen. Off where the text to type is outside the scene. */ expand?: boolean }) {
  const { settings, updateSettings } = useSettings(), { theme } = useTheme(), frame = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null);
  const latest = useRef({ make, onFrame }); latest.current = { make, onFrame };
  const [state, setState] = useState<'loading' | 'ready' | 'none'>(() => canDraw3D() ? 'loading' : 'none'), [attempt, setAttempt] = useState(0), [large, setLarge] = useState(false);
  const dark = theme.group === 'dark', { accent, silk } = theme, { scenery } = settings;
  useEffect(() => {
    if (!canDraw3D()) return;
    let gone = false, lost: (() => void) | null = null;
    const surface = canvas.current!, box = frame.current!, sizes = new ResizeObserver(() => { stage.current?.resize(); stage.current?.draw(0); });
    // Building takes a moment, so the page is painted first.
    const timer = setTimeout(() => {
      if (gone) return;
      try {
        world.current = latest.current.make({ dark, accent, silk, light: scenery === 'light' || (scenery === 'auto' && window.matchMedia('(pointer: coarse)').matches), calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
        stage.current = new Stage(surface, world.current, box, scenery); stage.current.draw(0); sizes.observe(box); setState('ready');
        const stop = (event: Event) => { event.preventDefault(); setState('loading'); setAttempt(value => value + 1); };
        surface.addEventListener('webglcontextlost', stop); lost = () => surface.removeEventListener('webglcontextlost', stop);
      } catch (error) { console.error(error); setState('none'); }
    }, 30);
    return () => { gone = true; clearTimeout(timer); lost?.(); sizes.disconnect(); stage.current?.dispose(); stage.current = null; world.current = null; };
  }, [dark, accent, silk, scenery, attempt, world]);
  useEffect(() => {
    if (!running || state !== 'ready') return;
    let request = 0, before = performance.now();
    const loop = (now: number) => {
      const real = (now - before) / 1000, dt = Math.min(.05, real); before = now;
      latest.current.onFrame?.(Math.min(.25, real)); stage.current?.draw(dt, real); request = requestAnimationFrame(loop);
    };
    request = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(request);
  }, [running, state, attempt]);
  useEffect(() => { const change = () => setLarge(document.fullscreenElement === frame.current); document.addEventListener('fullscreenchange', change); return () => document.removeEventListener('fullscreenchange', change); }, []);
  const toggleLarge = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void frame.current?.requestFullscreen?.().catch(() => {}); };
  return <div className={`game-stage scene-stage ${className}`} ref={frame} data-dark={dark} data-large={large}>
    {state !== 'none' && <canvas key={attempt} ref={canvas} aria-hidden="true"/>}
    {state === 'loading' && <p className="scene-wait" role="status">Building the scene…</p>}
    {state === 'none' ? <div className="game-cover"><h2>This browser cannot draw 3D</h2><p>Turn on hardware acceleration in its settings, or play one of the quick drills. They all work without it.</p></div> : <div className="scene-over" style={{ fontFamily: typingFont(settings) }}>{state === 'ready' && children}</div>}
    {state !== 'none' && <div className="scene-tools">
      <button type="button" className="scene-tool" aria-pressed={settings.gameSounds} aria-label="Sounds" title={settings.gameSounds ? 'Turn the sounds off' : 'Turn the sounds on'} onClick={() => updateSettings({ gameSounds: !settings.gameSounds })}>{settings.gameSounds ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
      {expand && document.fullscreenEnabled && <button type="button" className="scene-tool" aria-pressed={large} aria-label="Full screen" title={large ? 'Leave full screen' : 'Full screen'} onClick={toggleLarge}>{large ? <Minimize2 size={19}/> : <Maximize2 size={19}/>}</button>}
    </div>}
  </div>;
}

/** A word that hangs in the scene. It is ordinary text, so it stays sharp and uses the chosen typeface. */
export function SceneWord({ id, word, typed, now = false, tone, note }: { id: string; word: string; typed: number; now?: boolean; tone?: 'bonus' | 'warn' | 'quiet'; note?: ReactNode }) {
  return <div className="scene-label" data-anchor={id} data-now={now} data-tone={tone}><span className="scene-word">{typed > 0 && <b>{word.slice(0, typed)}</b>}{now && typed < word.length ? <><u>{word[typed] === ' ' ? '\u2423' : word[typed]}</u>{word.slice(typed + 1)}</> : word.slice(typed)}</span>{note && <small>{note}</small>}</div>;
}

/** Numbers over the scene, where the eyes already are. */
export function SceneHud({ items, children }: { items: { label: string; value: ReactNode }[]; children?: ReactNode }) {
  return <div className="scene-hud"><dl>{items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>{children}</div>;
}
const lifeShapes = { shoe: 'M5 20 C2 13 3 3 12 3 C21 3 22 13 19 20 H15.4 C17.4 14.500 17.600 7 12 7 C6.400 7 6.600 14.500 8.600 20Z', shield: 'M12 2.500 20 5.500 V11 C20 16.500 16.500 20 12 21.800 C7.500 20 4 16.500 4 11 V5.500Z', flame: 'M12 2 C13 7 18.500 9 18.500 15 A6.500 6.500 0 0 1 5.500 15 C5.500 11.500 8 10.500 8.500 7.500 C10 8.500 10.800 9.500 11 11 C12.500 8.500 12.500 5 12 2Z' };
/** What is left of something: horseshoes or shields. */
export function Lives({ left, total, label, picture = 'shoe' }: { left: number; total: number; label: string; picture?: keyof typeof lifeShapes }) {
  return <span className="scene-lives" role="img" aria-label={`${left} of ${total} ${label} left`}>{Array.from({ length: total }, (_, index) => <svg key={index} viewBox="0 0 24 24" data-left={index < left} aria-hidden="true"><path d={lifeShapes[picture]}/></svg>)}</span>;
}
/** The line to type at the foot of the scene, when the words are not out in it. */
export function SceneLine({ text, typed, slip = false, note, children }: { text: string; typed: number; slip?: boolean; note?: ReactNode; children?: ReactNode }) {
  return <div className="scene-line" data-slip={slip}><p>{typed > 0 && <b>{text.slice(0, typed)}</b>}{typed < text.length && <u>{text[typed] === ' ' ? '\u2423' : text[typed]}</u>}{text.slice(typed + 1)}</p>{children}{note && <small>{note}</small>}</div>;
}
/** A long text on one line. The next key keeps its place and the words come to it. */
export function SceneTape({ text, typed, slip = false, note }: { text: string; typed: number; slip?: boolean; note?: ReactNode }) {
  return <div className="scene-line scene-tape" data-slip={slip}><p><b>{text.slice(Math.max(0, typed - 40), typed)}</b>{typed < text.length && <u>{text[typed] === ' ' ? '\u2423' : text[typed]}</u>}<span>{text.slice(typed + 1, typed + 90)}</span></p>{note && <small>{note}</small>}</div>;
}
/** Short messages over the scene, one at a time. */
export function useCall() {
  const [call, setCall] = useState<{ id: number; text: string; bad: boolean } | null>(null);
  return { call, shout: useCallback((text: string, bad = false) => setCall(last => ({ id: (last?.id ?? 0) + 1, text, bad })), []), hush: useCallback(() => setCall(null), []) };
}
