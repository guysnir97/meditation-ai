import { useEffect, useRef, useState } from "react";

/** Matches the orb's 10 s breath (see .orb-core in index.css): in to 4.5 s, a short hold, out from 5.5 s. */
const CYCLE = 10;
const phaseAt = (t: number) => (t < 4.5 ? "Breathe in" : t < 5.5 ? "Hold" : "Breathe out");

/**
 * Words that follow the breathing orb. Mount it together with the orb, and pass the same running state,
 * so both start and pause at the same moment.
 */
export function BreathGuide({ running }: { running: boolean }) {
  const [label, setLabel] = useState(phaseAt(0));
  const elapsed = useRef(0);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      elapsed.current = (elapsed.current + (now - last) / 1000) % CYCLE;
      last = now;
      setLabel(phaseAt(elapsed.current));
    }, 100);
    return () => clearInterval(t);
  }, [running]);

  return (
    <p aria-live="off" key={label} className="animate-fade-up text-xs font-medium uppercase tracking-[0.3em] text-lilac-soft/80">
      {label}
    </p>
  );
}
