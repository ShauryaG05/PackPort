import { useEffect, useState } from "react";

/** Becomes true once `pending` has lasted longer than `delayMs`. */
export function useSlowNotice(pending, delayMs = 5000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending, delayMs]);

  return slow;
}
