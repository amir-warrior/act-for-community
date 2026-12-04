"use server";

import { HONEYPOT_FIELD, parseApplication, type Application, type FieldErrors } from "@/lib/applications";

/** What the visitor typed, sent back so the form can refill itself after an error. */
export type SubmittedValues = Partial<Record<"name" | "contact" | "age" | "message" | "consent", string>>;

export type SubmitState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "invalid"; errors: FieldErrors; values: SubmittedValues }
  | { status: "error"; message: string; values: SubmittedValues };

function submittedValues(form: FormData): SubmittedValues {
  const values: SubmittedValues = {};
  for (const key of ["name", "contact", "age", "message", "consent"] as const) {
    const value = form.get(key);
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

const GENERIC_ERROR = "We couldn't send your application right now. Please try again in a minute or message us on Instagram.";

/**
 * Keys live only in environment variables (Vercel → Settings → Environment
 * Variables, or .env.local on your computer). They are read here, on the
 * server, and never reach the visitor's browser.
 */
function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

async function insertApplication(application: Application): Promise<boolean> {
  const config = supabaseConfig();
  if (!config) {
    console.error("[applications] SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set");
    return false;
  }

  try {
    const res = await fetch(`${config.url}/rest/v1/applications`, {
      method: "POST",
      headers: {
        apikey: config.key,
        "Content-Type": "application/json",
        // The public key may insert but not read, so don't ask for the row back.
        Prefer: "return=minimal",
      },
      body: JSON.stringify(application),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[applications] Supabase insert failed", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[applications] Supabase request failed", err);
    return false;
  }
}

export async function submitApplication(_prev: SubmitState, form: FormData): Promise<SubmitState> {
  // Bots fill every field. Pretend it worked and store nothing.
  if (form.get(HONEYPOT_FIELD)) return { status: "success" };

  const parsed = parseApplication(form);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values: submittedValues(form) };

  const saved = await insertApplication(parsed.data);
  return saved ? { status: "success" } : { status: "error", message: GENERIC_ERROR, values: submittedValues(form) };
}
