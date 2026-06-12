"use client";

/**
 * Task detail page.
 * Loads the task + its form template, renders JSONForms generically,
 * and provides claim/complete actions — all tracked in the API console.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTracedFetch } from "@/app/context/ApiTraceContext";
import { TaskForm } from "@/components/TaskForm";
import { StateBadge } from "@/components/StateBadge";
import { Spinner } from "@/components/Spinner";
import type { HumanTask } from "@/lib/types";

function timeStr(ms?: number) {
  if (!ms) return "—";
  return new Date(ms).toLocaleString();
}

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const taskId = params?.taskId as string;
  const tracedFetch = useTracedFetch();

  const [task, setTask] = useState<HumanTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Action states
  const [claiming, setClaiming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  // ── Load task ────────────────────────────────────────────────────────────────
  const loadTask = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError(null);

    const { data, error: err } = await tracedFetch<HumanTask>(
      `/api/human/tasks/${taskId}`
    );

    if (err) {
      setError(err);
    } else if (data) {
      setTask(data);
    }

    setLoading(false);
  }, [taskId, tracedFetch]);

  useEffect(() => {
    loadTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  // ── Claim ────────────────────────────────────────────────────────────────────
  const handleClaim = useCallback(async () => {
    if (!taskId) return;
    setClaiming(true);
    setActionError(null);

    const { error: err } = await tracedFetch<HumanTask>(
      `/api/human/tasks/${taskId}/claim`,
      { method: "POST" }
    );

    if (err) {
      setActionError(err);
    } else {
      // Reload to get updated claimant / state
      await loadTask();
    }

    setClaiming(false);
  }, [taskId, tracedFetch, loadTask]);

  // ── Complete ─────────────────────────────────────────────────────────────────
  const handleComplete = useCallback(
    async (formData: Record<string, unknown>) => {
      if (!taskId) return;
      setSubmitting(true);
      setActionError(null);

      const { error: err } = await tracedFetch<unknown>(
        `/api/human/tasks/${taskId}/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );

      if (err) {
        setActionError(err);
      } else {
        setCompleted(true);
        // Navigate back to inbox after a short delay
        setTimeout(() => router.push("/"), 1500);
      }

      setSubmitting(false);
    },
    [taskId, tracedFetch, router]
  );

  // ─────────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <Spinner />
          Loading task…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8">
        <Link
          href="/"
          className="text-sm text-slate-400 hover:text-slate-200 mb-6 inline-block"
        >
          ← Back to inbox
        </Link>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!task) return null;

  if (completed) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 text-center">
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-12">
          <p className="text-emerald-300 text-2xl font-bold mb-2">✓ Task Completed</p>
          <p className="text-slate-400 text-sm">
            The workflow is resuming. Redirecting to inbox…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Back + header */}
      <div className="mb-6">
        <Link
          href="/"
          className="text-sm text-slate-400 hover:text-slate-200 transition mb-3 inline-block"
        >
          ← Back to inbox
        </Link>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">
              {task.displayName ?? task.definitionName ?? "Human Task"}
            </h1>
            {task.workflowName && (
              <p className="text-sm text-slate-400 mt-1">
                Workflow: {task.workflowName}
              </p>
            )}
          </div>
          <StateBadge state={task.state} />
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Form (2/3) ── */}
        <div className="lg:col-span-2">
          <TaskForm
            task={task}
            onClaim={handleClaim}
            onComplete={handleComplete}
            claiming={claiming}
            submitting={submitting}
            actionError={actionError}
          />
        </div>

        {/* ── Metadata sidebar (1/3) ── */}
        <div className="space-y-6">
          {/* Task details */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-slate-300 mb-4">
              Task Details
            </h2>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Task ID</dt>
                <dd className="text-slate-200 font-mono text-xs break-all mt-0.5">
                  {task.taskId}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Workflow ID</dt>
                <dd className="text-slate-200 font-mono text-xs break-all mt-0.5">
                  {task.workflowId ?? "—"}
                </dd>
              </div>

              {task.taskRefName && (
                <div>
                  <dt className="text-xs text-slate-500">Task Ref</dt>
                  <dd className="text-slate-200 font-mono text-xs mt-0.5">
                    {task.taskRefName}
                  </dd>
                </div>
              )}

              <div>
                <dt className="text-xs text-slate-500">State</dt>
                <dd className="mt-0.5">
                  <StateBadge state={task.state} />
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Assignee</dt>
                <dd className="text-slate-300 mt-0.5">
                  {task.assignee?.user ?? <span className="text-slate-600">—</span>}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Claimant</dt>
                <dd className="text-slate-300 mt-0.5">
                  {task.claimant?.user ?? <span className="text-slate-600">Unclaimed</span>}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Created</dt>
                <dd className="text-slate-400 text-xs mt-0.5">
                  {timeStr(task.createdOn)}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Updated</dt>
                <dd className="text-slate-400 text-xs mt-0.5">
                  {timeStr(task.updatedOn)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Form template info */}
          {task.humanTaskDef?.userFormTemplate && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-slate-300 mb-4">
                Form Template
              </h2>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Name</dt>
                  <dd className="text-slate-200 mt-0.5 font-mono text-xs">
                    {task.humanTaskDef.userFormTemplate.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Version</dt>
                  <dd className="text-slate-200 mt-0.5">
                    {task.humanTaskDef.userFormTemplate.version}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Output (if completed) */}
          {task.output && Object.keys(task.output).length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-slate-300 mb-3">
                Output
              </h2>
              <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-lg p-3 overflow-auto">
                {JSON.stringify(task.output, null, 2)}
              </pre>
            </div>
          )}

          {/* Reload button */}
          <button
            onClick={loadTask}
            className="w-full text-xs border border-slate-700 rounded-xl px-3 py-2 text-slate-400 hover:text-slate-200 hover:border-slate-500 transition"
          >
            Reload Task
          </button>
        </div>
      </div>
    </div>
  );
}
