"use client";

/**
 * Inbox page — polls Conductor for all open human tasks (ADMIN scope).
 * Shows a task card list that auto-refreshes, and links to each task's form.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTracedFetch } from "./context/ApiTraceContext";
import { StateBadge } from "@/components/StateBadge";
import { Spinner } from "@/components/Spinner";
import type { HumanTask, HumanTaskSearchResult } from "@/lib/types";

const POLL_MS = Number(process.env.NEXT_PUBLIC_POLL_MS ?? 5000);

function timeAgo(ms?: number) {
  if (!ms) return "—";
  const secs = Math.floor((Date.now() - ms) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

function TaskCard({ task }: { task: HumanTask }) {
  return (
    <Link
      href={`/tasks/${task.taskId}`}
      className="block px-4 py-4 hover:bg-slate-800/50 transition rounded-xl group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-100 truncate group-hover:text-white transition">
            {task.displayName ?? task.definitionName ?? "Human Task"}
          </p>

          <p className="text-xs text-slate-500 mt-1 truncate">
            <span className="text-slate-400">Workflow:</span>{" "}
            <span className="font-mono">{task.workflowId?.slice(0, 12)}…</span>
            {task.workflowName && (
              <>
                {" · "}
                <span>{task.workflowName}</span>
              </>
            )}
          </p>

          {(task.assignee || task.claimant) && (
            <p className="text-xs text-slate-500 mt-1">
              {task.claimant ? (
                <>
                  <span className="text-indigo-400">Claimed</span> by{" "}
                  <span className="text-slate-300">{task.claimant.user}</span>
                </>
              ) : task.assignee ? (
                <>
                  <span className="text-blue-400">Assigned</span> to{" "}
                  <span className="text-slate-300">{task.assignee.user}</span>
                </>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <StateBadge state={task.state} />
          <span className="text-xs text-slate-600">{timeAgo(task.updatedOn ?? task.createdOn)}</span>
        </div>
      </div>
    </Link>
  );
}

export default function InboxPage() {
  const tracedFetch = useTracedFetch();
  const [tasks, setTasks] = useState<HumanTask[]>([]);
  const [totalHits, setTotalHits] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTasks = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setLoading(true);
      setRefreshing(true);
      setError(null);

      const { data, error: err } = await tracedFetch<HumanTaskSearchResult>(
        "/api/human/search",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ size: 50 }),
        }
      );

      if (err) {
        setError(err);
      } else if (data) {
        setTasks(data.results ?? []);
        setTotalHits(data.totalHits ?? 0);
        setLastFetch(new Date());
      }

      setLoading(false);
      setRefreshing(false);
    },
    [tracedFetch]
  );

  // Initial load + visibility-aware polling
  useEffect(() => {
    fetchTasks();

    function schedule() {
      timerRef.current = setTimeout(() => {
        if (document.visibilityState === "visible") {
          fetchTasks({ silent: true });
        }
        schedule();
      }, POLL_MS);
    }

    schedule();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sortedTasks = [...tasks].sort(
    (a, b) => (b.updatedOn ?? b.createdOn ?? 0) - (a.updatedOn ?? a.createdOn ?? 0)
  );

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Page header */}
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Human Task Inbox</h1>
            <p className="text-slate-400 mt-1 text-sm">
              All open human tasks on your Conductor cluster · polls every{" "}
              {POLL_MS / 1000}s
            </p>
          </div>

          <div className="flex items-center gap-3">
            {refreshing && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Spinner size={12} />
                Refreshing…
              </div>
            )}
            <button
              onClick={() => fetchTasks({ silent: false })}
              disabled={loading || refreshing}
              className="text-xs border border-slate-700 rounded-lg px-3 py-1.5 text-slate-400 hover:text-slate-200 hover:border-slate-500 transition disabled:opacity-40"
            >
              Refresh
            </button>
          </div>
        </div>

        {lastFetch && (
          <p className="text-xs text-slate-600 mt-2">
            Last updated: {lastFetch.toLocaleTimeString()}
          </p>
        )}
      </div>

      {/* Main card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        {/* Card header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-sm font-semibold text-slate-200">
              Open Tasks
            </span>
            {!loading && !error && (
              <span className="ml-2 text-xs text-slate-500">
                {sortedTasks.length} shown
                {totalHits > sortedTasks.length && ` of ${totalHits}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Live poll indicator */}
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs text-slate-500">Live</span>
          </div>
        </div>

        {/* Body */}
        {loading && (
          <div className="flex items-center gap-2 text-slate-400 text-sm px-6 py-8">
            <Spinner />
            Loading tasks…
          </div>
        )}

        {!loading && error && (
          <div className="px-6 py-8">
            <p className="text-sm text-red-400">{error}</p>
            <p className="text-xs text-slate-500 mt-2">
              Check that your <code className="text-slate-300">.env.local</code> has
              valid credentials and <code className="text-slate-300">CONDUCTOR_SERVER_URL</code>.
            </p>
          </div>
        )}

        {!loading && !error && sortedTasks.length === 0 && (
          <div className="px-6 py-10 text-center">
            <p className="text-slate-400 text-sm">No open human tasks found.</p>
            <p className="text-slate-600 text-xs mt-2">
              Start a Conductor workflow that includes a <code>HUMAN</code> task to
              see it appear here.
            </p>
          </div>
        )}

        {!loading && !error && sortedTasks.length > 0 && (
          <div className="divide-y divide-slate-800/60 px-2">
            {sortedTasks.map((task) => (
              <TaskCard key={task.taskId} task={task} />
            ))}
          </div>
        )}
      </div>

      {/* How it works callout */}
      <div className="mt-8 bg-slate-900/50 border border-slate-800/60 rounded-2xl px-6 py-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-3">
          How this works
        </h3>
        <div className="space-y-2 text-xs text-slate-500">
          <p>
            <span className="text-slate-300 font-medium">Inbox polling</span> —
            Every {POLL_MS / 1000}s the app calls{" "}
            <code className="text-slate-300">POST /api/human/tasks/search</code>{" "}
            on your Conductor server with <code className="text-slate-300">searchType: &quot;ADMIN&quot;</code>.
          </p>
          <p>
            <span className="text-slate-300 font-medium">Form rendering</span> —
            Clicking a task fetches it with{" "}
            <code className="text-slate-300">withTemplate=true</code>, which returns
            the <code className="text-slate-300">jsonSchema</code> +{" "}
            <code className="text-slate-300">templateUI</code>. These are fed to{" "}
            <a
              href="https://jsonforms.io"
              target="_blank"
              className="text-indigo-400 hover:underline"
            >
              JSONForms
            </a>{" "}
            to render any custom form generically.
          </p>
          <p>
            <span className="text-slate-300 font-medium">API Console</span> —
            Expand the dock at the bottom to see every Conductor REST call, its
            request/response payloads, and a copy-pasteable cURL command.
          </p>
        </div>
      </div>
    </div>
  );
}
