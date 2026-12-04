/**
 * Validation for the website application forms. Pure functions only, so the
 * same rules run on the server no matter what the browser sends.
 */

export type ApplicationKind = "volunteer" | "help";
export type ApplicationField = "name" | "contact" | "age" | "message" | "consent";

export interface Application {
  kind: ApplicationKind;
  name: string;
  contact: string;
  age: number | null;
  message: string | null;
  consent: boolean;
}

export type FieldErrors = Partial<Record<ApplicationField, string>>;

export type ParseResult = { ok: true; data: Application } | { ok: false; errors: FieldErrors };

export const LIMITS = {
  name: 100,
  contact: 200,
  message: 3000,
  minAge: 10,
  maxAge: 100,
} as const;

/** Hidden field real people never fill in. Bots usually do. */
export const HONEYPOT_FIELD = "website";

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

function parseAge(raw: string): number | null | "invalid" {
  if (!raw) return null;
  if (!/^\d{1,3}$/.test(raw)) return "invalid";
  const age = Number(raw);
  return age >= LIMITS.minAge && age <= LIMITS.maxAge ? age : "invalid";
}

export function parseApplication(form: FormData): ParseResult {
  const kind = text(form, "kind");
  if (kind !== "volunteer" && kind !== "help") {
    return { ok: false, errors: { name: "Something went wrong. Please reload the page and try again." } };
  }

  const name = text(form, "name");
  const contact = text(form, "contact");
  const message = text(form, "message");
  const age = parseAge(text(form, "age"));
  const consent = form.get("consent") === "on";
  const errors: FieldErrors = {};

  if (!name) errors.name = "Please tell us your name.";
  else if (name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (contact.length < 3) errors.contact = "Please leave a phone number, Telegram, Instagram or email so we can reach you.";
  else if (contact.length > LIMITS.contact) errors.contact = `Please keep this under ${LIMITS.contact} characters.`;

  if (age === "invalid") errors.age = `Please enter an age between ${LIMITS.minAge} and ${LIMITS.maxAge}.`;

  if (kind === "help" && !message) errors.message = "Please tell us a little about your situation.";
  else if (message.length > LIMITS.message) errors.message = `Please keep this under ${LIMITS.message} characters.`;

  if (kind === "help" && !consent) errors.consent = "Please tick the consent box to continue.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: { kind, name, contact, age: age === "invalid" ? null : age, message: message || null, consent },
  };
}
