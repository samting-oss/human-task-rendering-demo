/**
 * Server-side Conductor client.
 *
 * NEVER import this in client components — it reads credentials.
 *
 * conductorFetch() is the single chokepoint for all Conductor calls.
 * Configuration is read from conductor.config.json (falling back to env vars)
 * via getConfig() — changes propagate within ~1 second, no restart needed.
 */

import { randomUUID } from "crypto";
import { getConfig, getConfigHash } from "./config";
import type { ApiTrace } from "./types";

// ─── Token cache ────────────────────────────────────────────────────────────────
// Keyed by a hash of the active config so credential changes auto-invalidate it.

let _cached: { token: string; expiresAt: number; configHash: string } | null = null;

export function clearTokenCache(): void {
  _cached = null;
}

async function getToken(): Promise<{ token: string; serverUrl: string }> {
  const cfg = getConfig();
  const hash = getConfigHash();
  const now = Date.now();

  if (_cached && _cached.configHash === hash && _cached.expiresAt - now > 60_000) {
    return { token: _cached.token, serverUrl: cfg.serverUrl };
  }

  const res = await fetch(`${cfg.serverUrl}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ keyId: cfg.keyId, keySecret: cfg.keySecret }),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Conductor auth failed (${res.status}): ${body}`);
  }

  const { token } = (await res.json()) as { token: string };

  try {
    const padded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(Buffer.from(padded, "base64").toString()) as {
      exp?: number;
    };
    const expiresAt = payload.exp ? payload.exp * 1000 : now + 3_600_000;
    _cached = { token, expiresAt, configHash: hash };
  } catch {
    _cached = { token, expiresAt: now + 3_600_000, configHash: hash };
  }

  return { token: _cached.token, serverUrl: cfg.serverUrl };
}

// ─── Error type ─────────────────────────────────────────────────────────────────

export class ConductorError extends Error {
  readonly trace: ApiTrace;
  readonly status: number;

  constructor(message: string, trace: ApiTrace, status: number) {
    super(message);
    this.name = "ConductorError";
    this.trace = trace;
    this.status = status;
  }
}

// ─── Core fetch wrapper ─────────────────────────────────────────────────────────

export async function conductorFetch<T>(
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string>
): Promise<{ data: T; trace: ApiTrace }> {
  const { token, serverUrl } = await getToken();

  const url = new URL(`${serverUrl}/${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  }

  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Authorization": token,
  };

  const start = Date.now();

  const res = await fetch(url.toString(), {
    method,
    headers: reqHeaders,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  const durationMs = Date.now() - start;
  const responseBody = await res.json().catch(() => null);

  const displayHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Authorization": `${token.slice(0, 40)}… [JWT — full value in curl]`,
  };

  const curlParts = [`curl -X ${method}`, `  '${url.toString()}'`];
  curlParts.push(`  -H 'Content-Type: application/json'`);
  curlParts.push(`  -H 'X-Authorization: ${token}'`);
  if (body !== undefined) {
    curlParts.push(`  -d '${JSON.stringify(body)}'`);
  }
  const curl = curlParts.join(" \\\n");

  const trace: ApiTrace = {
    id: randomUUID(),
    timestamp: Date.now(),
    label: `${method} /${path}`,
    method,
    url: url.toString(),
    requestBody: body ?? null,
    requestHeaders: displayHeaders,
    status: res.status,
    responseBody,
    durationMs,
    curl,
  };

  if (!res.ok) {
    throw new ConductorError(
      `Conductor ${method} /${path} failed (${res.status})`,
      trace,
      res.status
    );
  }

  return { data: responseBody as T, trace };
}
