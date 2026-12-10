"use client";

import { useEffect, useState } from "react";

/** Valor que se actualiza `delayMs` después del último cambio (búsquedas al escribir). */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
