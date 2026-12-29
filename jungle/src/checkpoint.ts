import { makeTrail } from "./trail";
import { createContext, useContext, useLayoutEffect, useState } from "react";

// Each preview mode has its own browser-local notebook.
export function notebook(
  owner: string,
  page: string,
  reportFailure: () => void,
) {
  const key = "jungle-v2:" + encodeURIComponent(owner) + ":" + page;
  let fields: Record<string, unknown> = {};
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === "object" && !Array.isArray(saved))
        fields = saved;
    }
  } catch {
    reportFailure();
  }
  let closed = false;
  function write(name: string, value: unknown) {
    if (closed || fields[name] === value) return;
    fields[name] = value;
    try {
      localStorage.setItem(key, JSON.stringify(fields));
    } catch {
      reportFailure();
    }
  }
  return {
    page,
    route: makeTrail(page),
    resumed: Object.keys(fields).length > 0,
    read: <T>(name: string, fallback: T) =>
      fields[name] === undefined ? fallback : (fields[name] as T),
    write,
    reset() {
      closed = true;
      try {
        localStorage.removeItem(key);
      } catch {
        reportFailure();
      }
    },
  };
}
export const Notebook = createContext<ReturnType<typeof notebook> | null>(null);
export function useSaved<T>(key: string, initial: T) {
  const book = useContext(Notebook)!;
  const [value, set] = useState<T>(() => book.read(key, initial));
  useLayoutEffect(() => {
    book.write(key, value);
  }, [book, key, value]);
  return [value, set] as const;
}
