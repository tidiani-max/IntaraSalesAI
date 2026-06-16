import { useEffect, useRef } from "react";

/**
 * Calls `fn` immediately, then every `intervalMs` milliseconds.
 * Stops when the component unmounts.
 */
export function usePolling(fn: () => void, intervalMs: number = 10000) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    fnRef.current();
    const id = setInterval(() => fnRef.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}