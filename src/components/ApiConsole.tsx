"use client";

import { useState } from "react";
import { useApiTrace } from "@/app/context/ApiTraceContext";
import type { ApiTrace } from "@/lib/types";

// Method badge colors
const methodStyles: Record<string, string> = {
  GET:    "bg-blue-500/20 text-blue-300 border-blue-500/30",
  POST:   "bg-green-500/20 text-green-300 border-green-500/30",
  PUT:    "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  PATCH:  "bg-orange-500/20 text-orange-300 border-orange-500/30",
  DELETE: "bg-red-500/20 text-red-300 border-red-500/30",
};

function MethodBadge({ method }: { method: string }) {
  const cls = methodStyles[method.toUpperCase()] ?? "bg-slate-600/20 text-slate-300 border-slate-600/30";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold border ${cls}`}>
      {method}
    </span>
  );
}

function StatusBadge({ status }: { status: number }) {
  const cls =
    status < 300
      ? "text-emerald-400"
      : status < 400
      ? "text-yellow-400"
      : "text-red-400";
  return <span className={`font-mono text-xs font-bold ${cls}`}>{status}</span>;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <button
      onClick={handleCopy}
      className="text-xs px-2 py-0.5 rounded border border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500 transition"
    >
      {copied ? "✓ Copied" : "Copy"}
    </button>
  );
}

function TraceEntry({ trace }: { trace: ApiTrace }) {
  const [expanded, setExpanded] = useState(false);

  // Show only the path portion of the URL
  const urlPath = (() => {
    try {
      return new URL(trace.url).pathname + new URL(trace.url).search;
    } catch {
      return trace.url;
    }
  })();

  return (
    <div className="border-b border-slate-800 last:border-0">
      {/* Summary row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-slate-800/40 transition group"
      >
        <MethodBadge method={trace.method} />
        <span className="flex-1 text-xs font-mono text-slate-300 truncate">
          {urlPath}
        </span>
        <StatusBadge status={trace.status} />
        <span className="text-xs text-slate-500 font-mono w-16 text-right shrink-0">
          {trace.durationMs}ms
        </span>
        <span className="text-slate-600 text-xs ml-1 group-hover:text-slate-400 transition">
          {expanded ? "▾" : "▸"}
        </span>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 bg-slate-950/30">
          {/* Request headers */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Request Headers
              </p>
            </div>
            <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">
              {Object.entries(trace.requestHeaders)
                .map(([k, v]) => `${k}: ${v}`)
                .join("\n")}
            </pre>
          </div>

          {/* Request body */}
          {trace.requestBody !== null && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                Request Body
              </p>
              <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(trace.requestBody, null, 2)}
              </pre>
            </div>
          )}

          {/* Response body */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Response Body
            </p>
            <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap max-h-64">
              {JSON.stringify(trace.responseBody, null, 2)}
            </pre>
          </div>

          {/* cURL */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                cURL
              </p>
              <CopyButton text={trace.curl} />
            </div>
            <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">
              {trace.curl}
            </pre>
            <p className="text-xs text-slate-600 mt-1">
              ⚠ Token is a short-lived JWT. In production, generate it server-side from your key/secret.
            </p>
          </div>

          {/* Timestamp */}
          <p className="text-xs text-slate-600">
            {new Date(trace.timestamp).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}

export function ApiConsole() {
  const { traces, clearTraces } = useApiTrace();
  const [open, setOpen] = useState(false);

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-800 bg-slate-900 shadow-2xl"
      style={{ maxHeight: open ? "380px" : "44px", transition: "max-height 0.25s ease" }}
    >
      {/* Header bar */}
      <div className="flex items-center gap-3 px-4 h-11 shrink-0">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 flex-1 text-left hover:text-slate-200 transition"
        >
          <span className="text-slate-500 text-xs">{open ? "▾" : "▸"}</span>
          <span className="text-sm font-semibold text-slate-300">
            Conductor API Console
          </span>
          {traces.length > 0 && (
            <span className="text-xs bg-slate-700 text-slate-300 rounded-full px-2 py-0.5 font-mono">
              {traces.length}
            </span>
          )}
        </button>

        {open && traces.length > 0 && (
          <button
            onClick={clearTraces}
            className="text-xs text-slate-500 hover:text-slate-300 transition"
          >
            Clear
          </button>
        )}

        <button
          onClick={() => setOpen((v) => !v)}
          className="text-slate-500 hover:text-slate-200 transition text-lg leading-none px-1"
          aria-label={open ? "Collapse API console" : "Expand API console"}
        >
          {open ? "✕" : "⊕"}
        </button>
      </div>

      {/* Trace list */}
      {open && (
        <div className="overflow-y-auto" style={{ maxHeight: "calc(380px - 44px)" }}>
          {traces.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500 text-center">
              No API calls yet. Interact with the inbox or a task to see Conductor
              requests here.
            </p>
          ) : (
            traces.map((t) => <TraceEntry key={t.id} trace={t} />)
          )}
        </div>
      )}
    </div>
  );
}
