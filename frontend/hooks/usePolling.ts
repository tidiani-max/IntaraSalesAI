import { useEffect, useRef } from "react";

/**
 * Calls `fn` immediately (when enabled), then every `intervalMs` milliseconds.
 * Stops when the component unmounts or when `enabled` becomes false.
 * Re-fires immediately as soon as `enabled` flips from false → true,
 * instead of waiting for the next interval tick.
 */
export function usePolling(
  fn: () => void,
  intervalMs: number = 10000,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) return;
    fnRef.current();
    const id = setInterval(() => fnRef.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}