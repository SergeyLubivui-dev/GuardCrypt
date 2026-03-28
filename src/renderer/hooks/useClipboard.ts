import { useState, useCallback, useRef, useEffect } from 'react';

interface UseClipboardReturn {
  copy: (text: string) => void;
  timeLeft: number | null;
  clear: () => void;
}

/**
 * Hook for clipboard management with auto-clear countdown.
 * @param autoClearMs Time in ms before clipboard is auto-cleared (default 30s).
 */
export function useClipboard(autoClearMs: number = 30000): UseClipboardReturn {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const deadlineRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    deadlineRef.current = null;
  }, []);

  const clear = useCallback(() => {
    clearTimers();
    setTimeLeft(null);
    window.guardCrypt?.clipboardClear();
  }, [clearTimers]);

  const copy = useCallback(
    (text: string) => {
      clearTimers();
      window.guardCrypt?.clipboardWrite(text);

      const deadline = Date.now() + autoClearMs;
      deadlineRef.current = deadline;
      setTimeLeft(Math.ceil(autoClearMs / 1000));

      timerRef.current = setInterval(() => {
        const remaining = Math.max(0, (deadlineRef.current ?? 0) - Date.now());
        const secondsLeft = Math.ceil(remaining / 1000);
        setTimeLeft(secondsLeft);

        if (remaining <= 0) {
          clear();
        }
      }, 1000);
    },
    [autoClearMs, clearTimers, clear]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return { copy, timeLeft, clear };
}
