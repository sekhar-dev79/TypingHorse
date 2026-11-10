import { useCallback, useEffect, useRef, useState } from 'react';

interface UseTimerReturn {
  timeLeft: number;
  elapsed: number;
  isRunning: boolean;
  startTimer: () => void;
  stopTimer: () => void;
  resetTimer: (newDuration?: number) => void;
}

export function useTimer(durationSeconds: number, onFinish?: () => void): UseTimerReturn {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const startTimeRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const durationRef = useRef(durationSeconds);
  const onFinishRef = useRef(onFinish);

  onFinishRef.current = onFinish;
  durationRef.current = durationSeconds;

  const tick = useCallback(() => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const remaining = Math.max(0, durationRef.current - elapsed);
    setTimeLeft(Math.ceil(remaining));

    if (remaining <= 0) {
      setIsRunning(false);
      onFinishRef.current?.();
      return;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startTimer = useCallback(() => {
    if (isRunning) return;
    startTimeRef.current = performance.now();
    setIsRunning(true);
    rafRef.current = requestAnimationFrame(tick);
  }, [isRunning, tick]);

  const stopTimer = useCallback(() => {
    setIsRunning(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
  }, []);

  const resetTimer = useCallback((newDuration?: number) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    const dur = newDuration ?? durationRef.current;
    durationRef.current = dur;
    setTimeLeft(dur);
    setIsRunning(false);
    startTimeRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const elapsed = isRunning
    ? Math.min(durationRef.current, (performance.now() - startTimeRef.current) / 1000)
    : 0;

  return { timeLeft, elapsed, isRunning, startTimer, stopTimer, resetTimer };
}
