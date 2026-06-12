"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import type { ApiTrace } from "@/lib/types";

// ─── Context ───────────────────────────────────────────────────────────────────

type ApiTraceContextValue = {
  traces: ApiTrace[];
  addTrace: (trace: ApiTrace) => void;
  clearTraces: () => void;
};

const ApiTraceContext = createContext<ApiTraceContextValue | null>(null);

export function ApiTraceProvider({ children }: { children: React.ReactNode }) {
  const [traces, setTraces] = useState<ApiTrace[]>([]);

  const addTrace = useCallback((trace: ApiTrace) => {
    setTraces((prev) => [trace, ...prev].slice(0, 100)); // keep last 100
  }, []);

  const clearTraces = useCallback(() => setTraces([]), []);

  return (
    <ApiTraceContext.Provider value={{ traces, addTrace, clearTraces }}>
      {children}
    </ApiTraceContext.Provider>
  );
}

export function useApiTrace() {
  const ctx = useContext(ApiTraceContext);
  if (!ctx) throw new Error("useApiTrace must be used within <ApiTraceProvider>");
  return ctx;
}

// ─── tracedFetch hook ─────────────────────────────────────────────────────────
// Wraps a fetch to a BFF route, extracts the trace, and adds it to the console.

export function useTracedFetch() {
  const { addTrace } = useApiTrace();
  const inFlight = useRef(new Set<string>());

  return useCallback(
    async function tracedFetch<T>(
      url: string,
      init?: RequestInit
    ): Promise<{ data: T | null; error: string | null }> {
      try {
        const res = await fetch(url, init);
        const json = (await res.json().catch(() => ({}))) as {
          data?: T;
          trace?: ApiTrace;
          error?: string;
        };

        if (json.trace) addTrace(json.trace);

        if (!res.ok) {
          return { data: null, error: json.error ?? `HTTP ${res.status}` };
        }

        return { data: (json.data ?? null) as T, error: null };
      } catch (err: unknown) {
        return {
          data: null,
          error: err instanceof Error ? err.message : "Network error",
        };
      }
    },
    [addTrace, inFlight]
  );
}
