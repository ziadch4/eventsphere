import { useEffect, useRef, useState } from "react";

export default function useCountUp(end, duration = 800) {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const target = typeof end === "number" && isFinite(end) ? end : 0;
    if (target <= 0) { setValue(0); return; }

    let startTs = null;

    const animate = (ts) => {
      if (!startTs) startTs = ts;
      const pct = Math.min((ts - startTs) / duration, 1);
      const eased = 1 - (1 - pct) ** 3; // ease-out cubic
      setValue(Math.round(eased * target));
      if (pct < 1) rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [end, duration]);

  return value;
}
