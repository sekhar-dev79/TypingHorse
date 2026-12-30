import { Horse } from '../brand/Horse';

/** A small plant that fills its box from the ground up. Its size comes from --growth on the parent. */
export function Plant({ kind = 0, bloom = false }: { kind?: number; bloom?: boolean }) {
  return <svg className="plant" viewBox="0 0 60 80" data-bloom={bloom} aria-hidden="true">
    <path className="plant-stem" d="M30 80 C30 60 27 45 30 26"/>
    <path className="plant-leaf" d="M29 62 C18 62 11 55 9 45 C20 45 28 51 29 62Z M30 54 C41 54 48 47 50 37 C39 37 31 43 30 54Z"/>
    {kind === 0 ? <g className="plant-flower">{[0, 60, 120, 180, 240, 300].map(turn => <ellipse key={turn} cx="30" cy="10" rx="6" ry="9" transform={`rotate(${turn} 30 21)`}/>)}<circle className="plant-heart" cx="30" cy="21" r="6"/></g>
      : kind === 1 ? <path className="plant-flower" d="M18 8 L24 16 L30 5 L36 16 L42 8 C45 24 39 31 30 31 C21 31 15 24 18 8Z"/>
      : <g className="plant-flower"><circle cx="30" cy="20" r="13"/><circle className="plant-heart" cx="30" cy="20" r="6"/></g>}
  </svg>;
}

const props: Record<string, JSX.Element> = {
  grove: <>{[60, 150, 330, 430, 560].map((x, index) => <g key={x} transform={`translate(${x} ${128 + index % 2 * 12})`}><path className="scene-wood" d="M-4 22h8v26h-8z"/><circle className="scene-leaf" r="26"/></g>)}</>,
  river: <><path className="scene-water" d="M300 200 C330 170 300 158 350 140 L420 140 C390 160 450 172 430 200Z"/><path className="scene-wood" d="M280 158 Q365 118 450 158 L450 166 Q365 128 280 166Z"/>{[90, 560].map(x => <circle key={x} className="scene-leaf" cx={x} cy="140" r="24"/>)}</>,
  mountain: <><path className="scene-rock" d="M60 172 L170 44 L250 130 L330 60 L450 172Z"/><path className="scene-snow" d="M170 44 L145 74 L163 70 L176 82 L190 70 L198 73Z M330 60 L309 80 L326 78 L338 88 L352 80Z"/></>,
  town: <>{[70, 190, 310, 430, 540].map((x, index) => <g key={x} transform={`translate(${x} ${index % 2 * -10})`}><path className="scene-wall" d="M0 118h66v54H0z"/><path className="scene-roof" d="M-7 120 L33 88 L73 120Z"/><path className="scene-light" d="M14 132h14v16H14z M38 132h14v16H38z"/></g>)}</>,
  castle: <><path className="scene-wall" d="M420 172V74h16v12h14V74h16v12h14V74h16v98z M600 172V74h16v12h14V74h16v12h14V74h16v98z M490 172v-60h112v60z"/><path className="scene-light" d="M530 172v-26a16 16 0 0 1 32 0v26z"/><path className="scene-flag" d="M458 74V44l26 9-26 9z M638 74V44l26 9-26 9z"/></>,
};
/** The road through one world. The horse walks it as you type, and a lamp lights at every landmark. */
export function KingdomScene({ progress = 0, scene = 'grove', active = false, landmarks = 4 }: { progress?: number; scene?: string; active?: boolean; landmarks?: number }) {
  return <div className={`kingdom-scene scene-${scene}`} aria-hidden="true">
    <svg viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice"><circle className="scene-sun" cx="690" cy="92" r="24"/><path className="scene-far" d="M0 150 Q120 90 260 140 T520 126 T800 140 V200 H0Z"/>{props[scene] ?? props.grove}<path className="scene-near" d="M0 172 Q200 160 400 172 T800 170 V200 H0Z"/></svg>
    <div className="scene-road">{Array.from({ length: landmarks }, (_, index) => <i key={index} data-lit={progress >= (index + 1) / landmarks - .001} style={{ left: `${(index + 1) / landmarks * 100}%` }}/>)}<span style={{ left: `${Math.min(1, progress) * 100}%` }}><Horse gait="trot" moving={active}/></span></div>
  </div>;
}
