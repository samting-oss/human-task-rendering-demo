import { NextResponse } from "next/server";
import { getConfig, saveConfig, readRawFileConfig } from "@/lib/config";
import { clearTokenCache } from "@/lib/conductor";

function maskSecret(s: string): string {
  if (!s) return "";
  return s.slice(0, 8) + "••••••••••••";
}

export async function GET() {
  const cfg = getConfig();
  const raw = readRawFileConfig();

  return NextResponse.json({
    serverUrl: cfg.serverUrl,
    keyId: cfg.keyId,
    keySecretMasked: maskSecret(cfg.keySecret),
    // Tell the client where each value came from
    source: {
      serverUrl: raw.serverUrl ? "file" : "env",
      keyId: raw.keyId ? "file" : "env",
      keySecret: raw.keySecret ? "file" : "env",
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      serverUrl?: string;
      keyId?: string;
      keySecret?: string;
    };

    // Start from the currently active config so partial updates work
    const current = getConfig();
    const raw = readRawFileConfig();

    const next = {
      serverUrl: (body.serverUrl ?? current.serverUrl).trim().replace(/\/$/, ""),
      keyId: (body.keyId ?? current.keyId).trim(),
      // Keep the existing secret if the client sent an empty string
      keySecret: body.keySecret?.trim() || raw.keySecret || current.keySecret,
    };

    if (!next.serverUrl || !next.keyId || !next.keySecret) {
      return NextResponse.json(
        { error: "serverUrl, keyId, and keySecret are all required." },
        { status: 400 }
      );
    }

    saveConfig(next);
    clearTokenCache();

    return NextResponse.json({
      ok: true,
      serverUrl: next.serverUrl,
      keyId: next.keyId,
      keySecretMasked: maskSecret(next.keySecret),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
