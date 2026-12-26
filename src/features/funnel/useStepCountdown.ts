import { useEffect, useState } from 'react';
import { fetchFunnelSettings } from '../../services/funnelService';
import type { FunnelStep } from '../../types/funnel';

export function useStepCountdown(step: FunnelStep) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchFunnelSettings().then((settings) => {
      if (cancelled) return;
      const map: Record<FunnelStep, number> = {
        1: settings.step1Seconds,
        2: settings.step2Seconds,
        3: settings.step3Seconds,
        4: settings.step4Seconds,
      };
      setSecondsLeft(map[step]);
    });
    return () => {
      cancelled = true;
    };
  }, [step]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : 0));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const isWaiting = secondsLeft === null || secondsLeft > 0;
  return { secondsLeft, isWaiting };
}
