import { GameWord } from './GameWord';
import { SessionReport } from '../results/SessionReport';
import { Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { generateWords } from "../../utils/wordGenerator";

type Difficulty = "easy" | "medium" | "hard";

const DIFFICULTY_SETTINGS = {
  easy: { spawnRateMs: 2500, fallSpeedYPerSecond: 5 },
  medium: { spawnRateMs: 1800, fallSpeedYPerSecond: 8 },
  hard: { spawnRateMs: 1200, fallSpeedYPerSecond: 12 },
};

interface Invader {
  id: number;
  word: string;
  typed: string;
  x: number; // 0 to 100
  y: number; // 0 to 100
  speed: number;
}

export function WordInvaders() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  const [score, setScore] = useState(0);
  const sessionStart = useRef(0);
  const sessionEnd = useRef(0);
  const [lives, setLives] = useState(3);
  const [invaders, setInvaders] = useState<Invader[]>([]);
  const [activeWordId, setActiveWordId] = useState<number | null>(null);

  const invadersRef = useRef<Invader[]>([]);
  const lastTimeRef = useRef<number>(performance.now());
  const reqRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const activeWordIdRef = useRef<number | null>(null);
  const livesRef = useRef(3);

  const startGame = useCallback(() => {
    sessionStart.current = performance.now();
    sessionEnd.current = 0;
    setIsPlaying(true);
    setIsGameOver(false);
    setScore(0);
    setLives(3);
    livesRef.current = 3;
    setInvaders([]);
    invadersRef.current = [];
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

  const spawnInvader = useCallback(() => {
    const wordGen = generateWords(1)[0] || "error";
    
    const x = 10 + Math.random() * 80; // keep away from edges
    const baseSpeed = DIFFICULTY_SETTINGS[difficulty].fallSpeedYPerSecond;
    const speedVariation = baseSpeed * 0.2;
    const speed = baseSpeed + (Math.random() * speedVariation * 2 - speedVariation);

    const newInvader: Invader = {
      id: nextIdRef.current++,
      word: wordGen.toLowerCase(),
      typed: "",
      x,
      y: 0,
      speed,
    };

    invadersRef.current.push(newInvader);
  }, [difficulty]);

  const update = useCallback((time: number) => {
    if (!isPlaying || isGameOver) return;

    const dt = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    // Spawn 
    const spawnRate = DIFFICULTY_SETTINGS[difficulty].spawnRateMs;
    if (time - spawnTimerRef.current > spawnRate) {
      spawnInvader();
      spawnTimerRef.current = time;
    }

    let lostLives = 0;
    const activeInvaders: Invader[] = [];
    let currentTargetLost = false;

    // Update positions
    for (let c of invadersRef.current) {
      c.y += c.speed * dt;
      if (c.y >= 90) { // Base line is at 90%
        lostLives++;
        if (activeWordIdRef.current === c.id) {
            currentTargetLost = true;
        }
      } else {
        activeInvaders.push(c);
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

    invadersRef.current = activeInvaders;
    setInvaders([...activeInvaders]);

    reqRef.current = requestAnimationFrame(update);
  }, [isPlaying, isGameOver, difficulty, spawnInvader, stopGame]);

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

      // IfBackspace
      if (e.key === "Backspace") {
          return; // No backspace in intense arcade
      }

      const key = e.key.toLowerCase();
      
      // If we don't have an active target, find one that starts with key
      let targetId = activeWordIdRef.current;
      
      if (targetId === null) {
          // Find lowest invader starting with key
          let lowestY = -1;
          for (let inv of invadersRef.current) {
              if (inv.word.startsWith(key) && inv.y > lowestY) {
                  lowestY = inv.y;
                  targetId = inv.id;
              }
          }
      }

      if (targetId !== null) {
          const invIdx = invadersRef.current.findIndex(i => i.id === targetId);
          if (invIdx !== -1) {
              const inv = invadersRef.current[invIdx];
              if (!inv) return;
              const expectedChar = inv.word[inv.typed.length];
              
              if (key === expectedChar) {
                  // Lock on
                  if (activeWordIdRef.current !== targetId) {
                      activeWordIdRef.current = targetId;
                      setActiveWordId(targetId);
                  }

                  inv.typed += key;
                  
                  // Destroyed?
                  if (inv.typed === inv.word) {
                      setScore(s => s + inv.word.length * 10);
                      invadersRef.current.splice(invIdx, 1);
                      activeWordIdRef.current = null;
                      setActiveWordId(null);
                  }
                  
                  setInvaders([...invadersRef.current]);
              } else {
                  // Missed char on active target lock
              }
          }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, isGameOver]);

  if (isGameOver) return <SessionReport title="Game complete." subtitle="Word defense"
    metrics={[{label:'Final score',value:score,note:'points earned'},{label:'Active time',value:`${Math.max(0,(sessionEnd.current-sessionStart.current)/1000).toFixed(1)}s`,note:'round duration'},{label:'Difficulty',value:difficulty,note:'challenge level'}]}
    details={[{label:'Game',value:'Word defense'},{label:'Characters in cleared words',value:score/10},{label:'Lives remaining',value:lives},{label:'Points per character',value:10}]}
    actions={<button className="primary-button" onClick={startGame}>Play again</button>} />;
  return (
    <div className="w-full flex flex-col items-center gap-6 animate-fade-in">
        {!isPlaying && (
            <div className="flex flex-col items-center gap-6 p-8 bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-(--th-shadow-subtle) w-full max-w-xl">
               <div className="text-center">
                  <h2 className="text-xl font-bold text-(--th-text-primary) mb-2">Word defense</h2>
                  <p className="text-sm text-(--th-text-muted)">Destroy the words before they hit your base by typing them.</p>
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
                     <span className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted)">Base Health</span>
                     <div className="flex gap-1 bg-(--th-surface-hover) p-1 rounded-full border border-(--th-divider)">
                         {Array.from({ length: 3 }).map((_, i) => (
                            <div 
                               key={i} 
                               className={`w-4 h-4 rounded-full transition-all duration-300 ${i < lives ? "bg-(--th-accent) shadow-[0_0_10px_var(--th-accent)]" : "bg-(--th-divider) opacity-30"}`} 
                            />
                         ))}
                     </div>
                 </div>
               </div>

               {/* Game Canvas */}
               <div className="relative w-full game-arena bg-(--th-surface) border border-(--th-divider) rounded-2xl shadow-inner overflow-hidden">
                   {/* Base Line */}
                   <div className="absolute bottom-[10%] w-full h-1 bg-(--th-accent) opacity-30 shadow-[0_0_15px_var(--th-accent)]" />
                   
                   {isPlaying && invaders.map((inv) => {
                       const isActive = inv.id === activeWordId;
                       return (
                           <div 
                              key={inv.id}
                              className={`absolute will-change-transform flex items-center justify-center px-4 py-2 rounded-lg text-lg font-mono font-bold tracking-widest transition-colors duration-100 ${
                                  isActive ? "bg-(--th-surface) border border-(--th-accent) shadow-[0_0_20px_var(--th-accent)]/30 text-(--th-text-primary)" : "bg-transparent text-(--th-text-secondary)"
                              }`}
                              style={{
                                  left: `${inv.x}%`,
                                  top: `${inv.y}%`,
                                  transform: "translate(-50%, -50%)"
                              }}
                           >
                               <GameWord word={inv.word} typed={inv.typed} active={isActive} />
                           </div>
                       )
                   })}

                   {isGameOver && (
                        <div className="absolute inset-0 bg-(--th-background)/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6 animate-fade-in">
                            <div className="text-center">
                                <h2 className="text-4xl font-black text-(--th-incorrect) mb-2 uppercase tracking-widest">Base Destroyed</h2>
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

