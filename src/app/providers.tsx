"use client";

import { ApiTraceProvider } from "./context/ApiTraceContext";
import { ApiConsole } from "@/components/ApiConsole";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ApiTraceProvider>
      {children}
      <ApiConsole />
    </ApiTraceProvider>
  );
}
