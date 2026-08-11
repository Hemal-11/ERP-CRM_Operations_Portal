import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
  value: number | null;
  durationMs?: number;
}

export function AnimatedNumber({ value, durationMs = 700 }: AnimatedNumberProps) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (value === null) return;
    const from = fromRef.current;
    const to = value;
    const start = performance.now();

    let frame: number;
    function tick(now: number) {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (value === null) return <span className="tile-value tile-value-placeholder">–</span>;
  return <span className="tile-value">{display}</span>;
}
