"use client";

/**
 * Generic human-task form renderer.
 *
 * Uses next/dynamic with ssr:false to load the JSONForms + MUI rendering
 * entirely on the client side, avoiding SSR/emotion cache issues.
 */

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HumanTask } from "@/lib/types";
import { Spinner } from "./Spinner";

// Lazy client-only import — avoids SSR issues with MUI emotion injection
const JsonFormsRenderer = dynamic(() => import("./JsonFormsRenderer"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center gap-2 text-slate-400 text-sm py-6">
      <Spinner />
      Loading form renderer…
    </div>
  ),
});

interface Props {
  task: HumanTask;
  onClaim: () => Promise<void>;
  onComplete: (formData: Record<string, unknown>) => Promise<void>;
  claiming: boolean;
  submitting: boolean;
  actionError: string | null;
}

export function TaskForm({
  task,
  onClaim,
  onComplete,
  claiming,
  submitting,
  actionError,
}: Props) {
  const formDataRef = useRef<Record<string, unknown>>(
    (task.input as Record<string, unknown>) ?? {}
  );
  const [showRaw, setShowRaw] = useState(false);

  // Reset form data when task changes (e.g., re-opening different tasks)
  useEffect(() => {
    formDataRef.current = (task.input as Record<string, unknown>) ?? {};
  }, [task.taskId, task.input]);

  const handleDataChange = useCallback((data: Record<string, unknown>) => {
    formDataRef.current = data;
  }, []);

  const handleSubmit = useCallback(() => {
    onComplete(formDataRef.current);
  }, [onComplete]);

  const fullTemplate = task.humanTaskDef?.fullTemplate;
  const schema = fullTemplate?.jsonSchema as object | undefined;
  const uischema = fullTemplate?.templateUI as import("@jsonforms/core").UISchemaElement | undefined;

  const isCompleted =
    task.state === "COMPLETED" ||
    task.state === "TIMED_OUT" ||
    task.state === "DELETED";
  const isClaimed = !!task.claimant?.user;

  return (
    <div className="space-y-6">
      {/* ── Form card ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-slate-100">
            {fullTemplate?.name ??
              task.humanTaskDef?.userFormTemplate?.name ??
              "Form"}
            {fullTemplate?.version !== undefined && (
              <span className="ml-2 text-xs text-slate-500 font-normal">
                v{fullTemplate.version}
              </span>
            )}
          </h2>

          {schema && (
            <button
              onClick={() => setShowRaw((v) => !v)}
              className="text-xs text-slate-500 hover:text-slate-300 transition border border-slate-700 rounded px-2 py-0.5"
            >
              {showRaw ? "Show Form" : "Show Schema"}
            </button>
          )}
        </div>

        {/* No template — show raw input */}
        {!schema && (
          <div>
            <p className="text-sm text-slate-400 mb-3">
              No User Form template found for this task. Raw input data:
            </p>
            <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-xl p-4 overflow-auto max-h-80">
              {JSON.stringify(task.input, null, 2)}
            </pre>
          </div>
        )}

        {/* Schema inspector */}
        {schema && showRaw && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                jsonSchema
              </p>
              <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-xl p-4 overflow-auto max-h-64">
                {JSON.stringify(schema, null, 2)}
              </pre>
            </div>
            {uischema && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  templateUI (uischema)
                </p>
                <pre className="text-xs font-mono text-slate-300 bg-slate-950/60 rounded-xl p-4 overflow-auto max-h-64">
                  {JSON.stringify(uischema, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* JSONForms rendered form */}
        {schema && !showRaw && (
          <div className="jsonforms-wrapper">
            <JsonFormsRenderer
              schema={schema}
              uischema={uischema}
              initialData={(task.input as Record<string, unknown>) ?? {}}
              readonly={isCompleted}
              onDataChange={handleDataChange}
            />
          </div>
        )}
      </div>

      {/* ── Actions card ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">Actions</h2>

        {isCompleted ? (
          <p className="text-sm text-slate-400">
            This task is{" "}
            <span className="font-semibold text-slate-200">{task.state}</span> —
            no further action required.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-400">
              {isClaimed
                ? `Claimed by ${task.claimant!.user}`
                : "Optionally claim the task, then fill the form and submit."}
            </p>

            {actionError && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {actionError}
              </p>
            )}

            {/* Claim */}
            {!isClaimed && (
              <button
                onClick={onClaim}
                disabled={claiming || submitting}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2.5 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {claiming && <Spinner />}
                {claiming ? "Claiming…" : "Claim Task"}
              </button>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting || claiming}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting && <Spinner />}
              {submitting ? "Submitting…" : "Submit & Complete Task"}
            </button>

            {!schema && (
              <p className="text-xs text-slate-600">
                No form template — submitting will complete the task with no output.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
