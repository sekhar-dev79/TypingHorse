import './journey.css';

export function Car({ rival = false }: { rival?: boolean }) {
  return <svg className="race-car" viewBox="0 0 80 36" aria-hidden="true"><path d="M6 14h12l11-9h23l12 9h9v14H6Z" fill={rival ? 'var(--th-text-secondary)' : 'var(--th-accent)'}/><path d="m30 9-6 6h32l-7-6Z" fill="var(--th-background)"/><circle cx="21" cy="28" r="7"/><circle cx="60" cy="28" r="7"/><circle cx="21" cy="28" r="3" fill="var(--th-text-primary)"/><circle cx="60" cy="28" r="3" fill="var(--th-text-primary)"/><path d="M9 19h8m48 0h7" stroke="var(--th-text-primary)" strokeWidth="3"/></svg>;
}

export function KingdomScene({ progress = 0, scene = 'grove', active = false }: { progress?: number; scene?: string; active?: boolean }) {
  return <div className={`kingdom-scene scene-${scene}`} data-running={active} aria-hidden="true">
    <svg viewBox="0 0 800 230" preserveAspectRatio="none"><circle cx="660" cy="42" r="22" className="scene-sun"/><path d="M0 170 140 60 240 140 380 40 570 170 690 80 800 170v60H0Z" className="scene-mountains"/><path d="M0 183Q200 120 410 180T800 170V230H0Z" className="scene-ground"/>{[60,180,460,580].map((x,i)=><g key={x} transform={`translate(${x} ${140+i%2*20})`}><path d="M0 40v25" stroke="var(--th-text-secondary)" strokeWidth="5"/><path d="m-25 40 25-55 25 55Z" fill="var(--th-accent)" opacity=".55"/></g>)}<g transform="translate(690 108)" className="scene-castle"><path d="M0 85V12h12v12h12V12h12v73m0 0V40h30v45m0 0V12h12v12h12V12h12v73" fill="var(--th-surface-hover)" stroke="var(--th-text-secondary)" strokeWidth="3"/><path d="M43 85V65a8 8 0 0 1 16 0v20" fill="var(--th-background)"/><path d="M48 40V0l22 8-22 8" stroke="var(--th-accent)" fill="var(--th-accent)"/></g><path d="M0 212H800" stroke="var(--th-divider)" strokeWidth="4"/></svg>
    <span className="kingdom-hero" style={{ left: `${8 + progress * 74}%` }}><span className="hero-head"/><span className="hero-body"/><i/><i/></span>
    {[0,1,2,3].map(i=><span key={i} className="kingdom-gem" data-collected={progress>=(i+1)/4} style={{left:`${24+i*19}%`}}>◆</span>)}
  </div>;
}
