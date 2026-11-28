import { NextRequest, NextResponse } from "next/server";
import { saveLeadToFirestore } from "@/lib/firebase";
import { recordLeadSubmission } from "@/lib/lead-submission";

export async function POST(req: NextRequest) {
  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid inquiry." }, { status: 400 });
  }
  const result = await recordLeadSubmission(input, lead => saveLeadToFirestore({
    ...lead, source: "FLML AI Solution Consultant Widget",
  }));
  return NextResponse.json(result.body, { status: result.status });
}
