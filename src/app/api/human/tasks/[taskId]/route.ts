import { NextResponse } from "next/server";
import { conductorFetch, ConductorError } from "@/lib/conductor";
import type { HumanTask } from "@/lib/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await params;

  try {
    const { data, trace } = await conductorFetch<HumanTask>(
      "GET",
      `human/tasks/${taskId}`,
      undefined,
      { withTemplate: "true" }
    );

    return NextResponse.json({ data, trace });
  } catch (err) {
    if (err instanceof ConductorError) {
      return NextResponse.json(
        { error: err.message, trace: err.trace },
        { status: err.status }
      );
    }
    console.error(`[/api/human/tasks/${taskId}]`, err);
    return NextResponse.json(
      { error: "Internal server error", trace: null },
      { status: 500 }
    );
  }
}
