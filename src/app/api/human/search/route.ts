import { NextResponse } from "next/server";
import { conductorFetch, ConductorError } from "@/lib/conductor";
import type { HumanTaskSearchResult } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    // Allow the client to pass filters; enforce ADMIN searchType
    const searchPayload = {
      searchType: "ADMIN",
      start: body.start ?? 0,
      size: body.size ?? 20,
      states: body.states ?? ["PENDING", "ASSIGNED", "IN_PROGRESS"],
      ...("definitionNames" in body ? { definitionNames: body.definitionNames } : {}),
      ...("fullTextQuery" in body ? { fullTextQuery: body.fullTextQuery } : {}),
    };

    const { data, trace } = await conductorFetch<HumanTaskSearchResult>(
      "POST",
      "human/tasks/search",
      searchPayload
    );

    return NextResponse.json({ data, trace });
  } catch (err) {
    if (err instanceof ConductorError) {
      return NextResponse.json(
        { error: err.message, trace: err.trace },
        { status: err.status }
      );
    }
    console.error("[/api/human/search]", err);
    return NextResponse.json(
      { error: "Internal server error", trace: null },
      { status: 500 }
    );
  }
}
