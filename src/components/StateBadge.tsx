const stateStyles: Record<string, string> = {
  PENDING:     "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  ASSIGNED:    "bg-blue-500/15 text-blue-300 border-blue-500/30",
  IN_PROGRESS: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  COMPLETED:   "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  TIMED_OUT:   "bg-red-500/15 text-red-300 border-red-500/30",
  DELETED:     "bg-slate-600/15 text-slate-400 border-slate-600/30",
};

export function StateBadge({ state }: { state?: string }) {
  const s = (state ?? "UNKNOWN").toUpperCase();
  const cls = stateStyles[s] ?? "bg-slate-700/20 text-slate-400 border-slate-700/30";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {s}
    </span>
  );
}
