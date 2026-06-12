import { NextResponse } from "next/server";

/**
 * Test credentials without saving them.
 * Attempts to exchange keyId + keySecret for a JWT.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      serverUrl?: string;
      keyId?: string;
      keySecret?: string;
    };

    const serverUrl = (body.serverUrl ?? "").trim().replace(/\/$/, "");
    const keyId = (body.keyId ?? "").trim();
    const keySecret = (body.keySecret ?? "").trim();

    if (!serverUrl || !keyId || !keySecret) {
      return NextResponse.json(
        { ok: false, error: "serverUrl, keyId, and keySecret are required to test." },
        { status: 400 }
      );
    }

    const start = Date.now();
    const res = await fetch(`${serverUrl}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyId, keySecret }),
      cache: "no-store",
    });
    const durationMs = Date.now() - start;

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json({
        ok: false,
        status: res.status,
        durationMs,
        error: text || `HTTP ${res.status}`,
      });
    }

    const { token } = (await res.json()) as { token: string };

    return NextResponse.json({
      ok: true,
      durationMs,
      tokenPreview: token.slice(0, 20) + "…",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
