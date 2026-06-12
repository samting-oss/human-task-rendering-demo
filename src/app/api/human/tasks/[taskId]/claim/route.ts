import { NextResponse } from "next/server";
import { conductorFetch, ConductorError } from "@/lib/conductor";
import type { HumanTask } from "@/lib/types";

const DEMO_USER_ID = process.env.DEMO_USER_ID ?? "demo-user";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await params;

  try {
    // Use the external-user claim endpoint so any application key can claim on behalf of a user.
    const { data, trace } = await conductorFetch<HumanTask>(
      "POST",
      `human/tasks/${taskId}/externalUser/${encodeURIComponent(DEMO_USER_ID)}`,
      undefined,
      { overrideAssignment: "false", withTemplate: "false" }
    );

    return NextResponse.json({ data, trace });
  } catch (err) {
    if (err instanceof ConductorError) {
      return NextResponse.json(
        { error: err.message, trace: err.trace },
        { status: err.status }
      );
    }
    console.error(`[/api/human/tasks/${taskId}/claim]`, err);
    return NextResponse.json(
      { error: "Internal server error", trace: null },
      { status: 500 }
    );
  }
}
