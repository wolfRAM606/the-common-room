import { useState, useEffect } from 'react';

/**
 * AnimatedCounter — Smooth number ticker/counter animation
 * Animates from 0 to the target number over a duration.
 */
export default function AnimatedCounter({ value = 0, duration = 800, suffix = '', prefix = '' }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const target = typeof value === 'number' ? value : parseFloat(value) || 0;
    if (target === 0) {
      setCount(0);
      return;
    }

    let start = 0;
    const isDecimal = target % 1 !== 0;
    const steps = 30;
    const stepTime = duration / steps;
    const increment = target / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(isDecimal ? Math.round(start * 10) / 10 : Math.floor(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [value, duration]);

  return <span>{prefix}{count}{suffix}</span>;
}
