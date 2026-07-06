import { useState, useEffect, useRef, useCallback } from 'react';

interface UseIdleTimerOptions {
  timeout: number;
  onIdle?: () => void;
  onActive?: () => void;
  events?: string[];
}

export function useIdleTimer({
  timeout,
  onIdle,
  onActive,
  events = ['mousedown', 'touchstart', 'keydown', 'mousemove', 'scroll'],
}: UseIdleTimerOptions) {
  const [isIdle, setIsIdle] = useState(false);
  const idleTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastActiveRef = useRef(Date.now());

  const resetTimer = useCallback(() => {
    if (isIdle) {
      setIsIdle(false);
      onActive?.();
    }
    lastActiveRef.current = Date.now();

    if (idleTimeoutRef.current) {
      clearTimeout(idleTimeoutRef.current);
    }

    idleTimeoutRef.current = setTimeout(() => {
      setIsIdle(true);
      onIdle?.();
    }, timeout);
  }, [timeout, isIdle, onIdle, onActive]);

  useEffect(() => {
    resetTimer();

    for (const event of events) {
      window.addEventListener(event, resetTimer, { passive: true });
    }

    return () => {
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
      for (const event of events) {
        window.removeEventListener(event, resetTimer);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const forceIdle = useCallback(() => {
    setIsIdle(true);
    onIdle?.();
  }, [onIdle]);

  return {
    isIdle,
    lastActive: lastActiveRef.current,
    forceIdle,
    resetTimer,
  };
}
