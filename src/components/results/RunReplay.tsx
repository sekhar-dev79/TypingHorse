import { ChevronsLeft, ChevronsRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { momentLabel, readStory, ReplayPlayer, type ReplayMark } from '../../core/replay';
import { BACK, BACK_WORD, type ReplayLog } from '../../core/replayLog';
import { playClick } from '../../core/SoundEngine';
import { speedIn, typingFont, unitLabel, useSettings } from '../../core/settingsStore';
import { gaitFor } from '../../lib/gaits';
import { Horse } from '../brand/Horse';
import { Keyboard } from '../keyboard/Keyboard';
import { Caret } from '../typing/Caret';
import { Word } from '../typing/Word';
import { Segmented } from '../ui/Segmented';
import './replay.css';

const rates = [{ value: .5, label: '½×' }, { value: 1, label: '1×' }, { value: 2, label: '2×' }, { value: 4, label: '4×' }];
const PAGE = 80;
const keyName = (key: string) => key === ' ' ? 'Space' : key === BACK || key === BACK_WORD ? 'Backspace' : key;
const times = (count: number, one: string, many: string) => count === 1 ? `1 ${one}` : `${count} ${many}`;

/** One line that says how the run went, the way someone watching would. */
function storyLine(marks: ReplayMark[], speeds: number[], fixes: number): string {
  const third = Math.max(1, Math.floor(speeds.length / 3)), mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
  const early = mean(speeds.slice(0, third)), late = mean(speeds.slice(-third)), change = early ? (late - early) / early : 0;
  const shape = change > .12 ? 'You finished faster than you started' : change < -.12 ? 'You started fast and slowed down' : 'You kept the same pace from start to finish';
  const mistakes = marks.filter(mark => mark.kind === 'mistake').length, pauses = marks.length - mistakes;
  return `${shape}, with ${mistakes ? times(mistakes, 'wrong key', 'wrong keys') : 'no wrong keys'}, ${pauses ? times(pauses, 'stop', 'stops') : 'no stops'} and ${fixes ? times(fixes, 'correction', 'corrections') : 'no corrections'}.`;
}

/** Plays a finished run back key by key, with the real timing, the stops and the slips. */
export function RunReplay({ log, autoPlay = false, heading = 'Watch how you typed' }: { log: ReplayLog; autoPlay?: boolean; heading?: string }) {
  const { settings } = useSettings();
  const player = useMemo(() => new ReplayPlayer(log), [log]), story = useMemo(() => readStory(log), [log]);
  const [frame, setFrame] = useState(() => player.seek(-1)), [playing, setPlaying] = useState(autoPlay), [rate, setRate] = useState(1), [all, setAll] = useState(false);
  const clock = useRef(0), text = useRef<HTMLDivElement>(null);
  const total = player.total, ended = frame.time >= total;
  const sound = useRef(settings); sound.current = settings;

  useEffect(() => { clock.current = 0; setFrame(player.seek(-1)); setPlaying(autoPlay); }, [player, autoPlay]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), handle = 0, heard = player.frame().keyAt;
    const step = (now: number) => {
      clock.current = Math.min(total, clock.current + Math.min(250, now - last) * rate); last = now;
      const next = player.seek(clock.current);
      if (next.keyAt !== heard) { heard = next.keyAt; playClick(sound.current.clickSound, sound.current.soundVolume, next.key); }
      setFrame(next);
      if (clock.current >= total) setPlaying(false); else handle = requestAnimationFrame(step);
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [playing, rate, player, total]);
  const jump = useCallback((time: number) => { clock.current = Math.max(0, Math.min(total, time)); setFrame(player.seek(clock.current || -1)); }, [player, total]);
  const toggle = () => { if (ended) jump(0); setPlaying(value => ended || !value); };
  /** Lands a moment before it happens, so there is something to see. */
  const watch = (mark: ReplayMark) => { jump(mark.at - 900); setPlaying(true); };
  const near = frame.time + 1000, following = story.marks.find(mark => mark.at > near), before = [...story.marks].reverse().find(mark => mark.at < frame.time - 1200);

  const { state } = frame, index = Math.min(state.currentWordIndex, state.words.length - 1), page = Math.floor(index / PAGE) * PAGE, from = Math.max(0, page - PAGE);
  const word = state.words[index], count = word?.chars.length ?? 0, char = Math.min(state.currentCharIndex, count);
  useLayoutEffect(() => {
    const box = text.current, at = box?.querySelector<HTMLElement>(`[data-word-index="${index}"]`);
    if (!box || !at) return;
    const line = parseFloat(getComputedStyle(box).lineHeight), top = at.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const target = Math.max(0, Math.round(top / line - 1) * line);
    if (Math.abs(box.scrollTop - target) > 2) box.scrollTop = target;
  }, [index, from]);
  const slice = Math.min(story.speeds.length - 1, Math.floor(frame.time / total * story.speeds.length)), now = story.speeds[slice] ?? 0, top = Math.max(1, ...story.speeds);
  const pausing = story.marks.some(mark => mark.kind === 'pause' && frame.time > mark.at + 700 && frame.time < mark.at + mark.ms);
  const recent = frame.time - frame.keyAt < 220 * Math.max(1, rate), gait = gaitFor(now), at = (time: number) => `${Math.min(100, time / total * 100)}%`;
  const marks = all ? story.marks : story.marks.slice(0, 8);

  return <section className="sheet replay" aria-labelledby="replay-title" data-playing={playing}>
    <header><div><h2 id="replay-title">{heading}</h2><p>{storyLine(story.marks, story.speeds, story.fixes)}</p></div>
      <div className="replay-now" aria-hidden="true"><Horse gait={gait.id} moving={playing && !pausing}/><p><strong>{speedIn(now, settings.speedUnit)}</strong> {unitLabel(settings.speedUnit)}<span>{pausing ? 'Stopped' : playing || frame.time ? 'at this moment' : 'press play'}</span></p></div>
    </header>
    <div className="replay-stage">
      <div ref={text} className="typing-area replay-text" data-typing-area data-highlight role="img" aria-label="The run being played back" style={{ fontFamily: typingFont(settings) }}>
        <Caret targetSelector={count && char < count ? `[data-word-index="${index}"] > span:nth-child(${char + 1})` : `[data-word-index="${index}"]${count ? ' > span:last-child' : ''}`} isActive isAfterChar={count > 0 && char >= count} caretStyle={settings.caretStyle === 'none' ? 'line' : settings.caretStyle} caretSmoothness={rate > 1 ? 'off' : 'normal'}/>
        <div className="typing-content">{state.words.slice(from, page + PAGE * 2).map((item, offset) => <span className="word-slot" key={from + offset}><Word word={item} wordIndex={from + offset} current={from + offset === index} indicateTypos="below"/><span className="gap"> </span></span>)}</div>
      </div>
      <div className="replay-keys"><Keyboard label="Keys as they were pressed" layout={settings.keyLayout} press={recent && frame.key ? { key: frame.key === BACK || frame.key === BACK_WORD ? 'Backspace' : frame.key, wrong: !frame.correct } : null}/></div>
    </div>
    <div className="replay-track">
      <div className="replay-speeds" aria-hidden="true">{story.speeds.map((speed, bar) => <i key={bar} data-done={bar <= slice && frame.time > 0} style={{ height: `${Math.max(4, speed / top * 100)}%` }}/>)}</div>
      {story.marks.map((mark, order) => <b key={order} aria-hidden="true" data-kind={mark.kind} style={{ left: at(mark.at), ...(mark.kind === 'pause' ? { width: at(mark.ms) } : {}) } as CSSProperties}/>)}
      <i className="replay-head" aria-hidden="true" style={{ left: at(frame.time) }}/>
      <input type="range" min={0} max={total} step={50} value={frame.time} aria-label="Moment in the run" aria-valuetext={`${momentLabel(frame.time)} of ${momentLabel(total)}`} onChange={event => jump(Number(event.target.value))}/>
    </div>
    <div className="replay-controls">
      <button type="button" className="primary-button replay-play" onClick={toggle}>{playing ? <><Pause size={20}/> Pause</> : ended ? <><RotateCcw size={19}/> Play again</> : <><Play size={20}/> Play</>}</button>
      <span className="replay-time">{momentLabel(frame.time)} / {momentLabel(total)}</span>
      <span className="replay-jumps"><button type="button" className="icon-button" disabled={!before} aria-label="Go to the mistake or stop before" title="Mistake or stop before" onClick={() => before && watch(before)}><ChevronsLeft size={22}/></button><button type="button" className="icon-button" disabled={!following} aria-label="Go to the next mistake or stop" title="Next mistake or stop" onClick={() => following && watch(following)}><ChevronsRight size={22}/></button></span>
      <Segmented label="Playing speed" value={rate} onChange={setRate} options={rates}/>
      <span className="replay-legend"><span><i data-kind="mistake"/> Wrong key</span><span><i data-kind="pause"/> Stop</span><span><i data-kind="speed"/> Speed</span></span>
    </div>
    {story.marks.length > 0 && <div className="replay-list"><h3>Moments worth a look</h3><ol>{marks.map((mark, order) => <li key={order}><button type="button" onClick={() => watch(mark)}><time>{momentLabel(mark.at)}</time>{mark.kind === 'mistake' ? <span>In <strong>{mark.word}</strong>, <kbd className="key">{keyName(mark.typed)}</kbd> in place of <kbd className="key">{keyName(mark.expected)}</kbd></span> : <span>Stopped for {(mark.ms / 1000).toFixed(1)} seconds before <strong>{mark.word}</strong></span>}<Play size={15} aria-hidden="true"/></button></li>)}</ol>
      {story.marks.length > 8 && <button type="button" className="text-button" onClick={() => setAll(value => !value)}>{all ? 'Show fewer' : `Show all ${story.marks.length}`}</button>}</div>}
  </section>;
}
