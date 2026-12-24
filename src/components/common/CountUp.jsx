import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../utils/capability.js";

/** Counts from 0 up to `to` once on mount. */
export default function CountUp({ to, duration = 900, suffix = "" }) {
  const [n, setN] = useState(prefersReducedMotion() ? to : 0);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setN(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return <>{n.toLocaleString("en-US")}{suffix}</>;
}
