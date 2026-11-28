export interface LeadSubmission {
  name: string;
  contact: string;
  projectBrief: string;
}

export type LeadSaveResult =
  | { success: true; mode: "firestore"; id: string }
  | { success: false; reason: "unconfigured" | "failed" };

export async function recordLeadSubmission(
  input: unknown,
  save: (lead: LeadSubmission) => Promise<LeadSaveResult>,
) {
  if (!input || typeof input !== "object") {
    return { status: 400, body: { success: false, error: "Name and contact info are required." } };
  }
  const fields = input as Record<string, unknown>;
  if (typeof fields.name !== "string" || !fields.name.trim() || fields.name.length > 120 ||
      typeof fields.contact !== "string" || !fields.contact.trim() || fields.contact.length > 200 ||
      (fields.projectBrief !== undefined && (typeof fields.projectBrief !== "string" || fields.projectBrief.length > 8000))) {
    return { status: 400, body: { success: false, error: "Please enter a name, contact details, and a valid project brief." } };
  }
  try {
    const result = await save({ name: fields.name.trim(), contact: fields.contact.trim(),
      projectBrief: typeof fields.projectBrief === "string" && fields.projectBrief.trim() ? fields.projectBrief.trim() : "General project inquiry" });
    if (!result.success) {
      return { status: result.reason === "unconfigured" ? 503 : 502,
        body: { success: false, error: "Your inquiry could not be saved. Please try again later or email info@firstlogicmetalab.com." } };
    }
    return { status: 200, body: { success: true, id: result.id, mode: result.mode } };
  } catch {
    return { status: 502, body: { success: false, error: "Your inquiry could not be saved. Please try again later or email info@firstlogicmetalab.com." } };
  }
}

/** Require a durable-save acknowledgement, including for legacy or malformed responses. */
export async function submitLead(input: LeadSubmission, fetcher: typeof fetch = fetch) {
  const response = await fetcher("/api/lead", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json();
  if (!response.ok || body?.success !== true || body?.mode !== "firestore" || typeof body?.id !== "string" || !body.id) {
    throw new Error("Your inquiry could not be saved. Please try again or email info@firstlogicmetalab.com.");
  }
  return body.id as string;
}
