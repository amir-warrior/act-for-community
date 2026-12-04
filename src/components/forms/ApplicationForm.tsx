"use client";

import { AlertCircle, Check, CheckCircle2, Loader2, Send } from "lucide-react";
import { useActionState, useId } from "react";
import { submitApplication, type SubmitState } from "@/app/actions/submit-application";
import { HONEYPOT_FIELD, LIMITS, type ApplicationField, type ApplicationKind } from "@/lib/applications";
import { buttonClasses } from "@/components/ui/Button";

const COPY: Record<ApplicationKind, { message: string; messageHint: string; submit: string; done: string }> = {
  volunteer: {
    message: "Which roles interest you? (optional)",
    messageHint: "Sports, fairs, drives, media, outreach, planning — or anything else.",
    submit: "Send my application",
    done: "Thank you! Your application has reached our team. We'll get in touch about upcoming events.",
  },
  help: {
    message: "Tell us what is happening",
    messageHint: "Share only what you feel comfortable with.",
    submit: "Send my request",
    done: "Thank you for trusting us. Your request has reached our core team, and we will contact you as soon as we can.",
  },
};

const fieldClasses =
  "mt-2 block w-full rounded-2xl border-0 bg-white px-4 py-3 text-base text-ink ring-1 ring-ink/15 transition-shadow " +
  "placeholder:text-ink/40 focus:ring-2 focus:ring-brand-500 focus:outline-none aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-400";

const INITIAL: SubmitState = { status: "idle" };

export function ApplicationForm({ kind }: { kind: ApplicationKind }) {
  const [state, action, pending] = useActionState(submitApplication, INITIAL);
  const uid = useId();
  const copy = COPY[kind];
  const errors = state.status === "invalid" ? state.errors : {};
  // React clears the form after each submit; refill it with what was typed.
  const values = state.status === "invalid" || state.status === "error" ? state.values : {};

  if (state.status === "success") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-5 text-ink ring-1 ring-emerald-200">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-600" aria-hidden />
        <p className="text-base leading-relaxed font-medium">{copy.done}</p>
      </div>
    );
  }

  const id = (field: string) => `${uid}-${field}`;
  const errorProps = (field: ApplicationField) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": id(`${field}-error`) } : {};
  const errorText = (field: ApplicationField) =>
    errors[field] ? (
      <p id={id(`${field}-error`)} className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <AlertCircle className="size-4 shrink-0" aria-hidden /> {errors[field]}
      </p>
    ) : null;

  return (
    <form action={action} noValidate className="relative space-y-5 text-ink">
      <input type="hidden" name="kind" value={kind} />
      {/* Hidden from people, tempting for bots. */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>
          Leave this empty <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <div>
          <label htmlFor={id("name")} className="text-sm font-bold">
            Your name
          </label>
          <input id={id("name")} name="name" defaultValue={values.name} required maxLength={LIMITS.name} autoComplete="name" className={fieldClasses} {...errorProps("name")} />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor={id("age")} className="text-sm font-bold">
            Age <span className="font-medium text-ink-soft">(optional)</span>
          </label>
          <input id={id("age")} name="age" defaultValue={values.age} inputMode="numeric" maxLength={3} className={fieldClasses} {...errorProps("age")} />
          {errorText("age")}
        </div>
      </div>

      <div>
        <label htmlFor={id("contact")} className="text-sm font-bold">
          How can we reach you?
        </label>
        <input
          id={id("contact")}
          name="contact"
          defaultValue={values.contact}
          required
          maxLength={LIMITS.contact}
          placeholder="Phone, Telegram, Instagram or email"
          className={fieldClasses}
          {...errorProps("contact")}
        />
        {errorText("contact")}
      </div>

      <div>
        <label htmlFor={id("message")} className="text-sm font-bold">
          {copy.message}
        </label>
        <p className="mt-1 text-sm text-ink-soft">{copy.messageHint}</p>
        <textarea
          id={id("message")}
          name="message"
          defaultValue={values.message}
          rows={kind === "help" ? 5 : 3}
          required={kind === "help"}
          maxLength={LIMITS.message}
          className={`${fieldClasses} resize-y`}
          {...errorProps("message")}
        />
        {errorText("message")}
      </div>

      {kind === "help" && (
        <div>
          <label className="group flex cursor-pointer gap-4 rounded-2xl bg-white p-4 ring-1 ring-ink/10 hover:ring-brand-300 sm:p-5">
            <span className="relative mt-0.5 shrink-0">
              <input
                type="checkbox"
                name="consent"
                defaultChecked={values.consent === "on"}
                className="peer size-6 cursor-pointer appearance-none rounded-lg border-2 border-ink/25 bg-white transition-colors checked:border-brand-600 checked:bg-brand-600 focus-visible:outline-3 focus-visible:outline-brand-400"
                {...errorProps("consent")}
              />
              <Check className="pointer-events-none absolute top-1 left-1 size-4 text-white opacity-0 transition-opacity peer-checked:opacity-100" aria-hidden strokeWidth={3} />
            </span>
            <span className="text-[15px] leading-relaxed">
              I agree that the core team of Act for Community may use the information I submit only to review my request and contact me. I understand it will be
              kept private and will not be published or shared.
            </span>
          </label>
          {errorText("consent")}
        </div>
      )}

      {state.status === "error" && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700 ring-1 ring-red-200">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={buttonClasses("sun", "lg", "w-full sm:w-auto")}>
        {pending ? <Loader2 className="size-[1.1em] animate-spin" aria-hidden /> : <Send className="size-[1.1em]" aria-hidden />}
        <span>{pending ? "Sending…" : copy.submit}</span>
      </button>
    </form>
  );
}
