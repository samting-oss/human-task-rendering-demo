"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Spinner } from "@/components/Spinner";

type ConfigStatus = {
  serverUrl: string;
  keyId: string;
  keySecretMasked: string;
  source: { serverUrl: string; keyId: string; keySecret: string };
};

type TestResult =
  | { ok: true; durationMs: number; tokenPreview: string }
  | { ok: false; error: string; status?: number; durationMs?: number };

function SourceTag({ source }: { source: string }) {
  return (
    <span
      className={`text-xs px-1.5 py-0.5 rounded font-mono ${
        source === "file"
          ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/30"
          : "bg-slate-700/40 text-slate-500 border border-slate-700"
      }`}
    >
      {source === "file" ? "config file" : "env var"}
    </span>
  );
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<ConfigStatus | null>(null);

  // Form state
  const [serverUrl, setServerUrl] = useState("");
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);

  // Action states
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [saveResult, setSaveResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d: ConfigStatus) => {
        setCurrent(d);
        setServerUrl(d.serverUrl);
        setKeyId(d.keyId);
        // Don't prefill the secret — user must re-enter to change it
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleTest() {
    setTesting(true);
    setTestResult(null);

    const res = await fetch("/api/config/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serverUrl, keyId, keySecret: keySecret || undefined }),
    });
    const data = (await res.json()) as TestResult;
    setTestResult(data);
    setTesting(false);
  }

  async function handleSave() {
    setSaving(true);
    setSaveResult(null);
    setTestResult(null);

    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serverUrl, keyId, keySecret: keySecret || undefined }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; keySecretMasked?: string; source?: ConfigStatus["source"] };

    if (res.ok && data.ok) {
      setSaveResult({ ok: true, msg: "Saved to conductor.config.json" });
      // Refresh displayed config
      setCurrent((prev) =>
        prev
          ? {
              ...prev,
              serverUrl,
              keyId,
              keySecretMasked: data.keySecretMasked ?? prev.keySecretMasked,
              source: { serverUrl: "file", keyId: "file", keySecret: keySecret ? "file" : prev.source.keySecret },
            }
          : prev
      );
      setKeySecret(""); // clear secret field after save
    } else {
      setSaveResult({ ok: false, msg: data.error ?? "Save failed" });
    }

    setSaving(false);
  }

  const inputCls =
    "w-full bg-slate-950/60 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono";

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <div className="mb-6">
        <Link
          href="/"
          className="text-sm text-slate-400 hover:text-slate-200 transition mb-3 inline-block"
        >
          ← Back to inbox
        </Link>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Conductor connection config. Values are saved to{" "}
          <code className="text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded text-xs">
            conductor.config.json
          </code>{" "}
          at the project root and take effect immediately — no restart needed.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <Spinner />
          Loading config…
        </div>
      ) : (
        <div className="space-y-6">
          {/* Current active config */}
          {current && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-slate-300 mb-4">
                Active Configuration
              </h2>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-500">Server URL</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300 truncate max-w-[280px]">
                      {current.serverUrl || <span className="text-slate-600">not set</span>}
                    </span>
                    <SourceTag source={current.source.serverUrl} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-500">Key ID</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300 truncate max-w-[280px]">
                      {current.keyId || <span className="text-slate-600">not set</span>}
                    </span>
                    <SourceTag source={current.source.keyId} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-500">Key Secret</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-300">
                      {current.keySecretMasked || <span className="text-slate-600">not set</span>}
                    </span>
                    <SourceTag source={current.source.keySecret} />
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Edit form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-slate-300 mb-5">
              Update Configuration
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Conductor Server URL
                  <span className="text-slate-600 ml-1">(must end without trailing slash)</span>
                </label>
                <input
                  type="url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://your-cluster.orkesconductor.io/api"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Key ID</label>
                <input
                  type="text"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Key Secret
                  <span className="text-slate-600 ml-1">
                    — leave blank to keep the saved value
                  </span>
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? "text" : "password"}
                    value={keySecret}
                    onChange={(e) => setKeySecret(e.target.value)}
                    placeholder={current?.keySecretMasked ? "Leave blank to keep current" : "Paste your key secret"}
                    className={`${inputCls} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-300 transition"
                  >
                    {showSecret ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </div>

            {/* Test result */}
            {testResult && (
              <div
                className={`mt-4 px-4 py-3 rounded-xl text-sm border ${
                  testResult.ok
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                    : "bg-red-500/10 border-red-500/20 text-red-300"
                }`}
              >
                {testResult.ok ? (
                  <>
                    ✓ Connection successful ({testResult.durationMs}ms) ·{" "}
                    <span className="font-mono text-xs opacity-70">
                      token: {testResult.tokenPreview}
                    </span>
                  </>
                ) : (
                  <>✗ {testResult.error}</>
                )}
              </div>
            )}

            {/* Save result */}
            {saveResult && (
              <div
                className={`mt-4 px-4 py-3 rounded-xl text-sm border ${
                  saveResult.ok
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                    : "bg-red-500/10 border-red-500/20 text-red-300"
                }`}
              >
                {saveResult.ok ? `✓ ${saveResult.msg}` : `✗ ${saveResult.msg}`}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleTest}
                disabled={testing || saving || !serverUrl || !keyId}
                className="flex items-center gap-2 border border-slate-700 text-slate-300 hover:text-slate-100 hover:border-slate-500 font-medium px-4 py-2.5 rounded-xl transition text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {testing && <Spinner size={14} />}
                {testing ? "Testing…" : "Test Connection"}
              </button>

              <button
                onClick={handleSave}
                disabled={saving || testing || !serverUrl || !keyId}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2.5 rounded-xl transition text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {saving && <Spinner size={14} />}
                {saving ? "Saving…" : "Save to Config File"}
              </button>
            </div>

            <p className="text-xs text-slate-600 mt-4">
              Saves to{" "}
              <code className="text-slate-500">
                {"{project root}"}/conductor.config.json
              </code>
              . The file is gitignored. Env vars in{" "}
              <code className="text-slate-500">.env.local</code> act as fallbacks for
              any field not set in the config file.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
