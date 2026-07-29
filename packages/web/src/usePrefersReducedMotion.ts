import { useEffect, useState } from "react";

/**
 * Tracks the `prefers-reduced-motion` media query. The reader uses this to gate
 * auto-advance: when a user has asked for reduced motion, rapidly flashing words
 * (a photosensitivity/fatigue risk) must not start automatically — they get the
 * manual word-by-word stepper instead.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof matchMedia !== "function") return false;
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}
