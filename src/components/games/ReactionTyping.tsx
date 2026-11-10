import { GameWord } from './GameWord';
import { SessionReport } from '../results/SessionReport';
import { Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { generateWords } from "../../utils/wordGenerator";

type Difficulty = "easy" | "medium" | "hard";

const DIFFICULTY_SETTINGS = {
  easy: { spawnRateMs: 1500, activeTimeMs: 3000 },
  medium: { spawnRateMs: 1000, activeTimeMs: 2000 },
  hard: { spawnRateMs: 600, activeTimeMs: 1200 },
};

interface Mole {
  id: number;
  word: string;
  typed: string;
  x: number;
  y: number;
  createdAt: number;
}

export function ReactionTyping() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  const [score, setScore] = useState(0);
  const sessionStart = useRef(0);
  const sessionEnd = useRef(0);
  const [lives, setLives] = useState(5);
  const [moles, setMoles] = useState<Mole[]>([]);
  const [activeWordId, setActiveWordId] = useState<number | null>(null);

  const molesRef = useRef<Mole[]>([]);
  const lastTimeRef = useRef<number>(performance.now());
  const reqRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const activeWordIdRef = useRef<number | null>(null);
  const livesRef = useRef(5);

  const startGame = useCallback(() => {
    sessionStart.current = performance.now();
    sessionEnd.current = 0;
    setIsPlaying(true);
    setIsGameOver(false);
    setScore(0);
    setLives(5);
    livesRef.current = 5;
    setMoles([]);
    molesRef.current = [];
    setActiveWordId(null);
    activeWordIdRef.current = null;
    lastTimeRef.current = performance.now();
    spawnTimerRef.current = performance.now();
    nextIdRef.current = 1;
  }, []);

  const stopGame = useCallback(() => {
    sessionEnd.current = performance.now();
    setIsPlaying(false);
    setIsGameOver(true);
    setActiveWordId(null);
    activeWordIdRef.current = null;
  }, []);

  const spawnMole = useCallback(() => {
    // Shorter words for whack a mole
    const wordList = generateWords(10).filter(w => w.length <= 5);
    const word = wordList.length > 0 ? wordList[0] : "cat";
    
    // Grid 5x5 essentially
    const x = 10 + Math.random() * 80; 
    const y = 10 + Math.random() * 80;

    const newMole: Mole = {
      id: nextIdRef.current++,
      word: word as string,
      typed: "",
      x,
      y,
      createdAt: performance.now()
    };

    molesRef.current.push(newMole);
  }, []);

  const update = useCallback((time: number) => {
    if (!isPlaying || isGameOver) return;

    lastTimeRef.current = time;

    // Spawn 
    const spawnRate = DIFFICULTY_SETTINGS[difficulty].spawnRateMs;
    const activeTime = DIFFICULTY_SETTINGS[difficulty].activeTimeMs;

    if (time - spawnTimerRef.current > spawnRate) {
      if (molesRef.current.length < 5) { // max 5 moles
        spawnMole();
      }
      spawnTimerRef.current = time;
    }

    let lostLives = 0;
    const activeMoles: Mole[] = [];
    let currentTargetLost = false;

    // Remove expired moles
    for (let m of molesRef.current) {
      if (time - m.createdAt > activeTime) {
        lostLives++;
        if (activeWordIdRef.current === m.id) {
            currentTargetLost = true;
        }
      } else {
        activeMoles.push(m);
      }
    }

    if (currentTargetLost) {
        activeWordIdRef.current = null;
        setActiveWordId(null);
    }

    if (lostLives > 0) {
        livesRef.current -= lostLives;
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
            stopGame();
        }
    }

    molesRef.current = activeMoles;
    setMoles([...activeMoles]);

    reqRef.current = requestAnimationFrame(update);
  }, [isPlaying, isGameOver, difficulty, spawnMole, stopGame]);

  useEffect(() => {
    if (isPlaying && !isGameOver) {
      reqRef.current = requestAnimationFrame(update);
      return () => cancelAnimationFrame(reqRef.current);
    }
  }, [isPlaying, isGameOver, update]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, button, [role="dialog"]')) return;
      if (!isPlaying || isGameOver || e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) {
        return;
      }

      const key = e.key.toLowerCase();
      
      let targetId = activeWordIdRef.current;
      
      if (targetId === null) {
          // Find mole starting with key 
          for (let m of molesRef.current) {
              if (m.word.startsWith(key)) {
                  targetId = m.id;
                  break;
              }
          }
      }

      if (targetId !== null) {
          const mIdx = molesRef.current.findIndex(i => i.id === targetId);
          if (mIdx !== -1) {
              const m = molesRef.current[mIdx];
              if (!m) return;
              const expectedChar = m.word[m.typed.length];
              
              if (key === expectedChar) {
                  // Lock on
                  if (activeWordIdRef.current !== targetId) {
                      activeWordIdRef.current = targetId;
                      setActiveWordId(targetId);
                  }

                  m.typed += key;
                  
                  // Destroyed?
                  if (m.typed === m.word) {
                      setScore(s => s + m.word.length * 20);
                      molesRef.current.splice(mIdx, 1);
                      activeWordIdRef.current = null;
                      setActiveWordId(null);
                  }
                  
                  setMoles([...molesRef.current]);
              }
          }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, isGameOver]);

  if (isGameOver) return <SessionReport title="Game complete." subtitle="Reaction Grid"
    metrics={[{label:'Final score',value:score,note:'points earned'},{label:'Active time',value:`${Math.max(0,(sessionEnd.current-sessionStart.current)/1000).toFixed(1)}s`,note:'round duration'},{label:'Difficulty',value:difficulty,note:'challenge level'}]}
    details={[{label:'Game',value:'Reaction Grid'},{label:'Characters in cleared words',value:score/20},{label:'Lives remaining',value:lives},{label:'Points per character',value:20}]}
    actions={<button className="primary-button" onClick={startGame}>Play again</button>} />;
  return (
    <div className="w-full flex flex-col items-center gap-6 animate-fade-in">
        {!isPlaying && (
            <div className="flex flex-col items-center gap-6 p-8 bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-(--th-shadow-subtle) w-full max-w-xl">
               <div className="text-center">
                  <h2 className="text-xl font-bold text-(--th-text-primary) mb-2">Reaction grid</h2>
                  <p className="text-sm text-(--th-text-muted)">Words pop up! Type them before they disappear.</p>
               </div>

               <div className="flex flex-col gap-2 w-full">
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
               
               <button 
                  onClick={startGame}
                  className="mt-4 flex items-center justify-center gap-2 w-full py-4 rounded-xl bg-(--th-accent) text-(--th-background) font-black uppercase tracking-widest hover:opacity-90 transition-opacity"
               >
                  <Play size={16} />
                  {isGameOver ? "Play Again" : "Start Game"}
               </button>
            </div>
        )}

        {(isPlaying || isGameOver) && (
            <div className="w-full max-w-4xl flex flex-col gap-4">
               {/* HUD */}
               <div className="flex justify-between items-center px-4">
                 <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted)">Score</span>
                    <span className="text-2xl font-black text-(--th-text-primary) font-mono tabular-nums">{score}</span>
                 </div>
                 <div className="flex gap-2 items-center">
                     <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted)">Lives</span>
                     <div className="flex gap-1 bg-(--th-surface-hover) p-1 rounded-full border border-(--th-divider)">
                         {Array.from({ length: 5 }).map((_, i) => (
                            <div 
                               key={i} 
                               className={`w-3 h-3 rounded-full transition-all duration-300 ${i < lives ? "bg-(--th-incorrect) shadow-[0_0_10px_var(--th-incorrect)]" : "bg-(--th-divider) opacity-30"}`} 
                            />
                         ))}
                     </div>
                 </div>
               </div>

               {/* Game Canvas */}
               <div className="relative w-full game-arena bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-inner overflow-hidden cursor-crosshair">
                   
                   {isPlaying && moles.map((m) => {
                       const isActive = m.id === activeWordId;
                       // scale based on how much time is left (to give user visual cue)
                       const age = performance.now() - m.createdAt;
                       const maxAge = DIFFICULTY_SETTINGS[difficulty].activeTimeMs;
                       const remainingPercent = Math.max(0, 1 - (age / maxAge));
                       
                       return (
                           <div 
                              key={m.id}
                              className={`absolute will-change-transform flex flex-col items-center justify-center transition-colors duration-100 animate-fade-in-up`}
                              style={{
                                  left: `${m.x}%`,
                                  top: `${m.y}%`,
                                  transform: "translate(-50%, -50%)"
                              }}
                           >
                                <div className={`px-4 py-2 rounded-xl text-xl font-mono font-black tracking-widest ${
                                  isActive ? "bg-(--th-surface) text-(--th-text-primary) border-2 border-(--th-accent) shadow-[0_0_20px_var(--th-accent)]/30" : "bg-(--th-surface-hover) border border-(--th-divider) text-(--th-text-secondary)"
                                }`}>
                                   <GameWord word={m.word} typed={m.typed} active={isActive} />
                                </div>
                                {/* Timer bar below mole */}
                                <div className="w-16 h-1 bg-(--th-background) mt-2 rounded-full overflow-hidden">
                                     <div 
                                         className={`h-full ${remainingPercent < 0.3 ? "bg-(--th-incorrect)" : "bg-(--th-accent)"}`}
                                         style={{ width: `${remainingPercent * 100}%` }}
                                     />
                                </div>
                           </div>
                       )
                   })}

                   {isGameOver && (
                        <div className="absolute inset-0 bg-(--th-background)/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6 animate-fade-in">
                            <div className="text-center">
                                <h2 className="text-4xl font-black text-(--th-incorrect) mb-2 uppercase tracking-widest">Game Over</h2>
                                <p className="text-lg text-(--th-text-secondary)">Final Score: <strong className="text-(--th-text-primary) font-mono">{score}</strong></p>
                            </div>
                            <button 
                                 onClick={startGame}
                                 className="flex items-center gap-2 px-6 py-3 rounded-xl bg-(--th-surface-hover) text-(--th-text-primary) font-bold uppercase tracking-widest hover:bg-(--th-surface) transition-colors border border-(--th-divider) shadow-sm"
                            >
                                 <RotateCcw size={16} /> Play Again
                            </button>
                            <button 
                                 onClick={() => { setIsGameOver(false); setIsPlaying(false); }}
                                 className="text-xs font-bold uppercase tracking-widest text-(--th-text-muted) hover:text-(--th-text-secondary)"
                            >
                                Back to Menu
                            </button>
                        </div>
                    )}
               </div>
            </div>
        )}
    </div>
  );
}

