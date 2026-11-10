import { SessionReport } from '../results/SessionReport';
import { Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export type Difficulty = "easy" | "medium" | "hard";
export type CharMode = "letters" | "digits" | "alphanumeric" | "punctuation";

// --- Game Constants & Helpers ---
const CHAR_MAP: Record<CharMode, string> = {
  letters: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  alphanumeric: "abcdefghijklmnopqrstuvwxyz0123456789",
  punctuation: ".,!?;:'\"()[]-",
};

const DIFFICULTY_SETTINGS = {
  easy: { spawnRateMs: 2000, fallSpeedYPerSecond: 10 },
  medium: { spawnRateMs: 1200, fallSpeedYPerSecond: 15 },
  hard: { spawnRateMs: 700, fallSpeedYPerSecond: 25 },
};

interface FallingChar {
  id: number;
  char: string;
  x: number; // 0 to 100 (%)
  y: number; // 0 to 100 (%)
  speed: number;
}

export function FallingCharacters() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [charMode, setCharMode] = useState<CharMode>("letters");
  
  const [score, setScore] = useState(0);
  const sessionStart = useRef(0);
  const sessionEnd = useRef(0);
  const [lives, setLives] = useState(5);
  const [chars, setChars] = useState<FallingChar[]>([]);

  const charsRef = useRef<FallingChar[]>([]);
  const lastTimeRef = useRef<number>(performance.now());
  const reqRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const livesRef = useRef(5);

  const startGame = useCallback(() => {
    sessionStart.current = performance.now();
    sessionEnd.current = 0;
    setIsPlaying(true);
    setIsGameOver(false);
    setScore(0);
    setLives(5);
    livesRef.current = 5;
    setChars([]);
    charsRef.current = [];
    lastTimeRef.current = performance.now();
    spawnTimerRef.current = performance.now();
    nextIdRef.current = 1;
  }, []);

  const stopGame = useCallback(() => {
    sessionEnd.current = performance.now();
    setIsPlaying(false);
    setIsGameOver(true);
  }, []);

  const spawnChar = useCallback(() => {
    const pool = CHAR_MAP[charMode];
    const char = pool[Math.floor(Math.random() * pool.length)];
    
    // X between 5% and 95%
    const x = 5 + Math.random() * 90;
    const baseSpeed = DIFFICULTY_SETTINGS[difficulty].fallSpeedYPerSecond;
    const speedVariation = baseSpeed * 0.2; // +/- 20%
    const speed = baseSpeed + (Math.random() * speedVariation * 2 - speedVariation);

    const newChar: FallingChar = {
      id: nextIdRef.current++,
      char: char as string,
      x,
      y: 0,
      speed,
    };

    charsRef.current.push(newChar);
  }, [charMode, difficulty]);

  // Game Loop
  const update = useCallback((time: number) => {
    if (!isPlaying || isGameOver) return;

    const dt = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    // Spawn new characters
    const spawnRate = DIFFICULTY_SETTINGS[difficulty].spawnRateMs;
    if (time - spawnTimerRef.current > spawnRate) {
      spawnChar();
      spawnTimerRef.current = time;
    }

    // Update positions
    let lostLives = 0;
    const activeChars: FallingChar[] = [];

    for (let c of charsRef.current) {
      c.y += c.speed * dt;
      if (c.y >= 100) {
        lostLives++;
      } else {
        activeChars.push(c);
      }
    }

    if (lostLives > 0) {
        livesRef.current -= lostLives;
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
            stopGame();
        }
    }

    charsRef.current = activeChars;
    setChars([...activeChars]); // trigger render

    reqRef.current = requestAnimationFrame(update);
  }, [isPlaying, isGameOver, difficulty, spawnChar, stopGame]);

  useEffect(() => {
    if (isPlaying && !isGameOver) {
      reqRef.current = requestAnimationFrame(update);
      return () => cancelAnimationFrame(reqRef.current);
    }
  }, [isPlaying, isGameOver, update]);

  // Keyboard input handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, button, [role="dialog"]')) return;
      if (!isPlaying || isGameOver || e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) {
        return;
      }

      const key = e.key;
      let hitIdx = -1;
      let maxDrop = -1;

      // Find the lowest falling character that matches the key
      charsRef.current.forEach((c, idx) => {
        if (c.char === key && c.y > maxDrop) {
          maxDrop = c.y;
          hitIdx = idx;
        }
      });

      if (hitIdx !== -1) {
        charsRef.current.splice(hitIdx, 1);
        setScore((s) => s + 10);
        setChars([...charsRef.current]);
      } else {
          // Missed keystroke penalty? 
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, isGameOver]);

  if (isGameOver) return <SessionReport title="Game complete." subtitle="Gravity Drops"
    metrics={[{label:'Final score',value:score,note:'points earned'},{label:'Active time',value:`${Math.max(0,(sessionEnd.current-sessionStart.current)/1000).toFixed(1)}s`,note:'round duration'},{label:'Difficulty',value:difficulty,note:'challenge level'}]}
    details={[{label:'Game',value:'Gravity Drops'},{label:'Characters caught',value:score/10},{label:'Lives remaining',value:lives},{label:'Points per character',value:10}]}
    actions={<button className="primary-button" onClick={startGame}>Play again</button>} />;
  return (
    <div className="w-full flex flex-col items-center gap-6 animate-fade-in">
      
      {/* Game Config UI */}
      {!isPlaying && (
        <div className="flex flex-col items-center gap-6 p-8 bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-(--th-shadow-subtle) w-full max-w-xl">
          <div className="text-center">
             <h2 className="text-xl font-bold text-(--th-text-primary) mb-2">Gravity drops</h2>
             <p className="text-sm text-(--th-text-muted)">Type the characters before they hit the ground.</p>
          </div>

          <div className="flex flex-col gap-4 w-full">
             <div className="flex flex-col gap-2">
                 <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted) ml-1">Mode</span>
                 <div className="flex flex-wrap gap-2">
                     {(["letters", "digits", "alphanumeric", "punctuation"] as CharMode[]).map((m) => (
                         <button
                           key={m}
                           onClick={() => setCharMode(m)}
                           disabled={isGameOver && livesRef.current > 0} // just for visual grouping
                           className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                             charMode === m
                               ? "bg-(--th-surface-hover) text-(--th-accent) shadow-inner border border-(--th-accent)/10"
                               : "bg-(--th-background) text-(--th-text-muted) hover:text-(--th-text-secondary) border border-transparent"
                           }`}
                         >
                           {m}
                         </button>
                     ))}
                 </div>
             </div>
             <div className="flex flex-col gap-2">
                 <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted) ml-1">Difficulty</span>
                 <div className="flex gap-2">
                     {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                         <button
                           key={d}
                           onClick={() => setDifficulty(d)}
                           className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                             difficulty === d
                               ? "bg-(--th-surface-hover) text-(--th-accent) shadow-inner border border-(--th-accent)/10"
                               : "bg-(--th-background) text-(--th-text-muted) hover:text-(--th-text-secondary) border border-transparent"
                           }`}
                         >
                           {d}
                         </button>
                     ))}
                 </div>
             </div>
          </div>
          
          <button 
             onClick={startGame}
             className="mt-4 flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-(--th-accent) text-(--th-background) font-black uppercase tracking-widest hover:opacity-90 transition-opacity"
          >
             <Play size={16} />
             {isGameOver ? "Play Again" : "Start Game"}
          </button>
        </div>
      )}

      {/* Game Area */}
      {(isPlaying || isGameOver) && (
        <div className="w-full max-w-3xl flex flex-col gap-4">
            
            {/* HUD */}
            <div className="flex justify-between items-center px-4">
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted)">Score</span>
                    <span className="text-2xl font-black text-(--th-text-primary) font-mono tabular-nums">{score}</span>
                </div>
                {/* Lives display */}
                <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div 
                           key={i} 
                           className={`w-3 h-3 rounded-full transition-all duration-300 ${i < lives ? "bg-(--th-accent) shadow-[0_0_8px_var(--th-accent)]" : "bg-(--th-divider) opacity-30"}`} 
                        />
                    ))}
                </div>
            </div>

            {/* Canvas / Play Area */}
            <div className="relative w-full game-arena bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-inner overflow-hidden">
                {/* Fall Line */}
                <div className="absolute bottom-0 w-full h-1 bg-(--th-incorrect)/50" />
                
                {isPlaying && chars.map((c) => (
                    <div 
                       key={c.id}
                       className="absolute font-mono text-2xl font-bold text-(--th-text-primary) will-change-transform shadow-[0_0_15px_rgba(255,255,255,0.1)] drop-shadow-md"
                       style={{
                           left: `${c.x}%`,
                           top: `${c.y}%`,
                           transform: "translate(-50%, -50%)"
                       }}
                    >
                        {c.char}
                    </div>
                ))}

                {isGameOver && (
                    <div className="absolute inset-0 bg-(--th-background)/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6 animate-fade-in">
                        <div className="text-center">
                            <h2 className="text-4xl font-black text-(--th-incorrect) mb-2 uppercase tracking-widest">Game Over</h2>
                            <p className="text-lg text-(--th-text-secondary)">Final Score: <strong className="text-(--th-text-primary) font-mono">{score}</strong></p>
                        </div>
                        <button 
                             onClick={startGame}
                             className="flex items-center gap-2 px-6 py-3 rounded-xl bg-(--th-surface-hover) text-(--th-accent) font-bold uppercase tracking-widest hover:bg-(--th-surface) transition-colors border border-(--th-accent)/20 shadow-[0_0_15px_var(--th-accent)]/20"
                        >
                             <RotateCcw size={16} /> Play Again
                        </button>
                        <button 
                             onClick={() => { setIsGameOver(false); setIsPlaying(false); }}
                             className="text-xs font-bold uppercase tracking-widest text-(--th-text-muted) hover:text-(--th-text-secondary)"
                        >
                            Change Settings
                        </button>
                    </div>
                )}
            </div>

            <div className="flex justify-center h-6 mt-2">
                 <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-(--th-text-muted)">
                    {isPlaying ? "Type the characters as they fall" : ""}
                 </p>
            </div>
        </div>
      )}
    </div>
  );
}

