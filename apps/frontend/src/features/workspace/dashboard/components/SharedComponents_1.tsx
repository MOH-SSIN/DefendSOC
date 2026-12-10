import { useEffect, useState, useSyncExternalStore } from 'react'

export const percent = (n: number, total: number): number => (total ? Math.round((n / total) * 100) : 0);
export const fmt = (n: number): string => Number(n ?? 0).toLocaleString('en-US');

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(REDUCED_MOTION);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

function getReducedMotionPreference() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

export function useCountUp(target: number, enabled = true, duration = 900) {
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotionPreference, () => false);
  const shouldAnimate = enabled && !reducedMotion && target !== 0 && duration > 0;
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    if (!shouldAnimate) return;

    const start = performance.now();
    let frameId = requestAnimationFrame(tick);

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      setAnimatedValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(frameId);
  }, [target, shouldAnimate, duration]);

  return shouldAnimate ? animatedValue : target;
}
