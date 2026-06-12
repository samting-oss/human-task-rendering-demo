import { NextResponse } from "next/server";
import { conductorFetch, ConductorError } from "@/lib/conductor";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await params;

  try {
    const formData = await req.json().catch(() => ({}));

    // complete=true resumes the workflow after this human task
    const { data, trace } = await conductorFetch<unknown>(
      "POST",
      `human/tasks/${taskId}/update`,
      formData,
      { complete: "true" }
    );

    return NextResponse.json({ data, trace });
  } catch (err) {
    if (err instanceof ConductorError) {
      return NextResponse.json(
        { error: err.message, trace: err.trace },
        { status: err.status }
      );
    }
    console.error(`[/api/human/tasks/${taskId}/complete]`, err);
    return NextResponse.json(
      { error: "Internal server error", trace: null },
      { status: 500 }
    );
  }
}
