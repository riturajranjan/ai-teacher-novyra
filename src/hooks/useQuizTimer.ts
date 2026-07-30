"use client";

import { useEffect, useRef, useState } from "react";

import { computeNextRemainingSeconds, hasTimerExpired } from "@/lib/quizPlayer";

/**
 * Real countdown from the quiz's own timeLimitSeconds. null means untimed —
 * never counts down, never expires. Calls onExpire exactly once when it
 * reaches 0 (the caller is expected to auto-submit from there).
 */
export function useQuizTimer(totalSeconds: number | null, onExpire: () => void) {
  const [remainingSeconds, setRemainingSeconds] = useState(totalSeconds ?? 0);
  const hasExpiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (totalSeconds === null) return;

    const interval = setInterval(() => {
      setRemainingSeconds((previous) => {
        const next = computeNextRemainingSeconds(previous);
        if (hasTimerExpired(next) && !hasExpiredRef.current) {
          hasExpiredRef.current = true;
          onExpireRef.current();
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [totalSeconds]);

  return { remainingSeconds, isUntimed: totalSeconds === null };
}
