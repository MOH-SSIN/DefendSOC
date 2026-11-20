import { useEffect, useState } from 'react'

export const percent = (n: number, total: number): number => (total ? Math.round((n / total) * 100) : 0);
export const fmt = (n: number): string => Number(n ?? 0).toLocaleString('en-US');


export function useCountUp(target: number, enabled = true, duration = 900) {
  const [value, setValue] = useState(enabled ? 0 : target)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!enabled || reduce || !target) {
      setValue(target)
      return
    }
    let raf : number;
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, enabled, duration])
  return value
}